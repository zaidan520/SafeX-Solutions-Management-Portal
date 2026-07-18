import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Plus, Trash2, UserCog } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { FieldError, Input, Label, Select } from "../components/ui/field";
import { createId, today } from "../lib/utils";
import type { Candidate, Mentor, Role, Semester, Student, Subject, Teacher } from "../lib/types";

const userSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["Admin", "Mentor", "Teacher", "Student"]),
  active: z.enum(["true", "false"]),
});

const mentorSchema = z.object({ name: z.string().min(2), email: z.string().email(), expertise: z.string().min(2), capacity: z.coerce.number().min(1).max(30), active: z.enum(["true", "false"]) });
const teacherSchema = z.object({ name: z.string().min(2), email: z.string().email(), expertise: z.string().min(2), active: z.enum(["true", "false"]) });
const studentSchema = z.object({ name: z.string().min(2), email: z.string().email(), active: z.enum(["true", "false"]) });
const semesterSchema = z.object({ name: z.string().min(2), startDate: z.string().min(1), endDate: z.string().min(1), status: z.enum(["Active", "Inactive"]) });
const subjectSchema = z.object({ name: z.string().min(2), code: z.string().min(2), semesterId: z.string().min(1), assignedTeacherId: z.string().optional() });

type UserForm = z.infer<typeof userSchema>;
type MentorForm = z.infer<typeof mentorSchema>;
type TeacherForm = z.infer<typeof teacherSchema>;
type StudentForm = z.infer<typeof studentSchema>;
type SemesterForm = z.infer<typeof semesterSchema>;
type SubjectForm = z.infer<typeof subjectSchema>;

type SettingsPageProps = {
  mentors: Mentor[];
  candidates: Candidate[];
  teachers: Teacher[];
  students: Student[];
  semesters: Semester[];
  subjects: Subject[];
  onCreate: (mentor: Mentor) => void;
  onUpdate: (mentor: Mentor) => void;
  onDelete: (mentorId: string) => void;
  onCreateUser: (user: { name: string; email: string; password: string; role: Role; active: boolean }) => void;
  onCreateTeacher: (teacher: Teacher) => void;
  onUpdateTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onCreateStudent: (student: Student) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onCreateSemester: (semester: Semester) => void;
  onUpdateSemester: (semester: Semester) => void;
  onDeleteSemester: (semesterId: string) => void;
  onCreateSubject: (subject: Subject) => void;
  onUpdateSubject: (subject: Subject) => void;
  onDeleteSubject: (subjectId: string) => void;
};

export function SettingsPage(props: SettingsPageProps) {
  return (
    <div className="space-y-8">
      <UserSection onCreateUser={props.onCreateUser} />
      <MentorSection mentors={props.mentors} candidates={props.candidates} onCreate={props.onCreate} onUpdate={props.onUpdate} onDelete={props.onDelete} />
      <TeacherSection teachers={props.teachers} onCreate={props.onCreateTeacher} onUpdate={props.onUpdateTeacher} onDelete={props.onDeleteTeacher} />
      <StudentSection students={props.students} onCreate={props.onCreateStudent} onUpdate={props.onUpdateStudent} onDelete={props.onDeleteStudent} />
      <SemesterSection semesters={props.semesters} onCreate={props.onCreateSemester} onUpdate={props.onUpdateSemester} onDelete={props.onDeleteSemester} />
      <SubjectSection subjects={props.subjects} semesters={props.semesters} teachers={props.teachers} onCreate={props.onCreateSubject} onUpdate={props.onUpdateSubject} onDelete={props.onDeleteSubject} />
      <Card>
        <CardHeader><CardTitle>Workspace policy</CardTitle><CardDescription>Admin controls the full internship and marks-entry workspace.</CardDescription></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <PolicyCard title="Admin" detail="Everything, including users and academic setup." />
          <PolicyCard title="Mentor" detail="Internship dashboard, candidates, groups, tasks, reports." />
          <PolicyCard title="Teacher" detail="Assigned subject attendance only." />
          <PolicyCard title="Student" detail="Own results and transcript only." />
        </CardContent>
      </Card>
    </div>
  );
}

function UserSection({ onCreateUser }: { onCreateUser: SettingsPageProps["onCreateUser"] }) {
  const [open, setOpen] = useState(false);
  const form = useForm<UserForm>({ resolver: zodResolver(userSchema), defaultValues: { name: "", email: "", password: "", role: "Student", active: "true" } });
  const submit = (values: UserForm) => { onCreateUser({ ...values, active: values.active === "true" }); form.reset(); setOpen(false); };
  return <SectionShell title="Create user" description="Create login accounts and link matching Mentor, Teacher, or Student profiles by email." action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Create user</Button>}>
    <Drawer open={open} onClose={() => setOpen(false)} title="Create user" description="Admin-only account creation."><form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
      <Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field>
      <Field label="Email" error={form.formState.errors.email?.message}><Input type="email" {...form.register("email")} /></Field>
      <Field label="Password" error={form.formState.errors.password?.message}><Input type="password" {...form.register("password")} /></Field>
      <Field label="Role" error={form.formState.errors.role?.message}><Select {...form.register("role")}><option>Admin</option><option>Mentor</option><option>Teacher</option><option>Student</option></Select></Field>
      <Field label="Status" error={form.formState.errors.active?.message}><Select {...form.register("active")}><option value="true">Active</option><option value="false">Paused</option></Select></Field>
      <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Create user</Button></div>
    </form></Drawer>
  </SectionShell>;
}

function MentorSection({ mentors, candidates, onCreate, onUpdate, onDelete }: { mentors: Mentor[]; candidates: Candidate[]; onCreate: (mentor: Mentor) => void; onUpdate: (mentor: Mentor) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState<Mentor | null>(null); const [open, setOpen] = useState(false);
  const form = useForm<MentorForm>({ resolver: zodResolver(mentorSchema), defaultValues: { name: "", email: "", expertise: "", capacity: 6, active: "true" } });
  useEffect(() => { form.reset(editing ? { ...editing, active: editing.active ? "true" : "false" } : { name: "", email: "", expertise: "", capacity: 6, active: "true" }); }, [editing, form, open]);
  const submit = (v: MentorForm) => { const item = { id: editing?.id ?? createId("mentor"), name: v.name, email: v.email, expertise: v.expertise, capacity: v.capacity, active: v.active === "true" }; editing ? onUpdate(item) : onCreate(item); setOpen(false); };
  return <SectionShell title="Manage mentors" description="Internship mentor profiles." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" />Add mentor</Button>}>
    <CardGrid>{mentors.map((m) => <ProfileCard key={m.id} title={m.name} subtitle={m.expertise} detail={`${candidates.filter((c) => c.mentorId === m.id).length} candidates assigned`} active={m.active} onEdit={() => { setEditing(m); setOpen(true); }} onDelete={() => onDelete(m.id)} />)}</CardGrid>
    <ProfileDrawer open={open} onClose={() => setOpen(false)} title={editing ? "Edit mentor" : "Add mentor"} form={form} onSubmit={submit} fields={<><Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label="Email" error={form.formState.errors.email?.message}><Input type="email" {...form.register("email")} /></Field><Field label="Expertise" error={form.formState.errors.expertise?.message}><Input {...form.register("expertise")} /></Field><Field label="Capacity" error={form.formState.errors.capacity?.message}><Input type="number" {...form.register("capacity")} /></Field><Field label="Status" error={form.formState.errors.active?.message}><Select {...form.register("active")}><option value="true">Active</option><option value="false">Paused</option></Select></Field></>} submitLabel={editing ? "Save mentor" : "Create mentor"} />
  </SectionShell>;
}

function TeacherSection({ teachers, onCreate, onUpdate, onDelete }: { teachers: Teacher[]; onCreate: (teacher: Teacher) => void; onUpdate: (teacher: Teacher) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState<Teacher | null>(null); const [open, setOpen] = useState(false);
  const form = useForm<TeacherForm>({ resolver: zodResolver(teacherSchema), defaultValues: { name: "", email: "", expertise: "", active: "true" } });
  useEffect(() => { form.reset(editing ? { ...editing, active: editing.active ? "true" : "false" } : { name: "", email: "", expertise: "", active: "true" }); }, [editing, form, open]);
  const submit = (v: TeacherForm) => { const item = { id: editing?.id ?? createId("teacher"), name: v.name, email: v.email, expertise: v.expertise, active: v.active === "true" }; editing ? onUpdate(item) : onCreate(item); setOpen(false); };
  return <SectionShell title="Manage teachers" description="Academic teacher profiles, independent from login accounts." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" />Add teacher</Button>}>
    <CardGrid>{teachers.map((t) => <ProfileCard key={t.id} title={t.name} subtitle={t.expertise} detail={t.email} active={t.active} onEdit={() => { setEditing(t); setOpen(true); }} onDelete={() => onDelete(t.id)} />)}</CardGrid>
    <ProfileDrawer open={open} onClose={() => setOpen(false)} title={editing ? "Edit teacher" : "Add teacher"} form={form} onSubmit={submit} fields={<><Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label="Email" error={form.formState.errors.email?.message}><Input type="email" {...form.register("email")} /></Field><Field label="Expertise" error={form.formState.errors.expertise?.message}><Input {...form.register("expertise")} /></Field><Field label="Status" error={form.formState.errors.active?.message}><Select {...form.register("active")}><option value="true">Active</option><option value="false">Paused</option></Select></Field></>} submitLabel={editing ? "Save teacher" : "Create teacher"} />
  </SectionShell>;
}

function StudentSection({ students, onCreate, onUpdate, onDelete }: { students: Student[]; onCreate: (student: Student) => void; onUpdate: (student: Student) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState<Student | null>(null); const [open, setOpen] = useState(false);
  const form = useForm<StudentForm>({ resolver: zodResolver(studentSchema), defaultValues: { name: "", email: "", active: "true" } });
  useEffect(() => { form.reset(editing ? { ...editing, active: editing.active ? "true" : "false" } : { name: "", email: "", active: "true" }); }, [editing, form, open]);
  const submit = (v: StudentForm) => { const item = { id: editing?.id ?? createId("student"), name: v.name, email: v.email, active: v.active === "true" }; editing ? onUpdate(item) : onCreate(item); setOpen(false); };
  return <SectionShell title="Manage students" description="Student profiles for attendance and results." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" />Add student</Button>}>
    <CardGrid>{students.map((s) => <ProfileCard key={s.id} title={s.name} subtitle={s.email} detail={s.userId ? "Linked login" : "No login linked"} active={s.active} onEdit={() => { setEditing(s); setOpen(true); }} onDelete={() => onDelete(s.id)} />)}</CardGrid>
    <ProfileDrawer open={open} onClose={() => setOpen(false)} title={editing ? "Edit student" : "Add student"} form={form} onSubmit={submit} fields={<><Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label="Email" error={form.formState.errors.email?.message}><Input type="email" {...form.register("email")} /></Field><Field label="Status" error={form.formState.errors.active?.message}><Select {...form.register("active")}><option value="true">Active</option><option value="false">Paused</option></Select></Field></>} submitLabel={editing ? "Save student" : "Create student"} />
  </SectionShell>;
}

function SemesterSection({ semesters, onCreate, onUpdate, onDelete }: { semesters: Semester[]; onCreate: (semester: Semester) => void; onUpdate: (semester: Semester) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState<Semester | null>(null); const [open, setOpen] = useState(false);
  const form = useForm<SemesterForm>({ resolver: zodResolver(semesterSchema), defaultValues: { name: "", startDate: today(), endDate: today(), status: "Active" } });
  useEffect(() => { form.reset(editing ?? { name: "", startDate: today(), endDate: today(), status: "Active" }); }, [editing, form, open]);
  const submit = (v: SemesterForm) => { const item = { id: editing?.id ?? createId("semester"), ...v }; editing ? onUpdate(item) : onCreate(item); setOpen(false); };
  return <SectionShell title="Semesters" description="Academic term management." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" />Add semester</Button>}>
    <CardGrid>{semesters.map((s) => <ProfileCard key={s.id} title={s.name} subtitle={`${s.startDate} to ${s.endDate}`} detail={s.status} active={s.status === "Active"} onEdit={() => { setEditing(s); setOpen(true); }} onDelete={() => onDelete(s.id)} />)}</CardGrid>
    <ProfileDrawer open={open} onClose={() => setOpen(false)} title={editing ? "Edit semester" : "Add semester"} form={form} onSubmit={submit} fields={<><Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label="Start date" error={form.formState.errors.startDate?.message}><Input type="date" {...form.register("startDate")} /></Field><Field label="End date" error={form.formState.errors.endDate?.message}><Input type="date" {...form.register("endDate")} /></Field><Field label="Status" error={form.formState.errors.status?.message}><Select {...form.register("status")}><option>Active</option><option>Inactive</option></Select></Field></>} submitLabel={editing ? "Save semester" : "Create semester"} />
  </SectionShell>;
}

function SubjectSection({ subjects, semesters, teachers, onCreate, onUpdate, onDelete }: { subjects: Subject[]; semesters: Semester[]; teachers: Teacher[]; onCreate: (subject: Subject) => void; onUpdate: (subject: Subject) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState<Subject | null>(null); const [open, setOpen] = useState(false);
  const validSemesters = useMemo(() => semesters.filter((s) => s.name && s.startDate && s.endDate), [semesters]);
  const form = useForm<SubjectForm>({ resolver: zodResolver(subjectSchema), defaultValues: { name: "", code: "", semesterId: validSemesters[0]?.id ?? "", assignedTeacherId: "" } });
  useEffect(() => { form.reset(editing ?? { name: "", code: "", semesterId: validSemesters[0]?.id ?? "", assignedTeacherId: "" }); }, [editing, form, open, validSemesters]);
  const submit = (v: SubjectForm) => { const item = { id: editing?.id ?? createId("subject"), name: v.name, code: v.code, semesterId: v.semesterId, assignedTeacherId: v.assignedTeacherId || undefined }; editing ? onUpdate(item) : onCreate(item); setOpen(false); };
  return <SectionShell title="Subjects" description="Subjects assigned to semesters and teachers." action={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" />Add subject</Button>}>
    <CardGrid>{subjects.map((s) => <ProfileCard key={s.id} title={`${s.code} - ${s.name}`} subtitle={semesters.find((x) => x.id === s.semesterId)?.name ?? "No semester"} detail={teachers.find((t) => t.id === s.assignedTeacherId)?.name ?? "Unassigned teacher"} active onEdit={() => { setEditing(s); setOpen(true); }} onDelete={() => onDelete(s.id)} />)}</CardGrid>
    <ProfileDrawer open={open} onClose={() => setOpen(false)} title={editing ? "Edit subject" : "Add subject"} form={form} onSubmit={submit} fields={<><Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label="Code" error={form.formState.errors.code?.message}><Input {...form.register("code")} /></Field><Field label="Semester" error={form.formState.errors.semesterId?.message}><Select {...form.register("semesterId")}><option value="">Select semester</option>{validSemesters.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.startDate} to {s.endDate})</option>)}</Select></Field><Field label="Teacher" error={form.formState.errors.assignedTeacherId?.message}><Select {...form.register("assignedTeacherId")}><option value="">Unassigned</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field></>} submitLabel={editing ? "Save subject" : "Create subject"} />
  </SectionShell>;
}

function SectionShell({ title, description, action, children }: { title: string; description: string; action: ReactNode; children: ReactNode }) {
  return <section className="space-y-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm text-muted-foreground">Admin controls</p><h2 className="text-2xl font-semibold tracking-normal">{title}</h2><p className="text-sm text-muted-foreground">{description}</p></div>{action}</div>{children}</section>;
}
function CardGrid({ children }: { children: ReactNode }) { return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>; }
function ProfileCard({ title, subtitle, detail, active, onEdit, onDelete }: { title: string; subtitle: string; detail: string; active: boolean; onEdit: () => void; onDelete: () => void }) { return <Card><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle>{title}</CardTitle><CardDescription>{subtitle}</CardDescription></div><Badge tone={active ? "green" : "neutral"}>{active ? "Active" : "Paused"}</Badge></div></CardHeader><CardContent className="space-y-4"><div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">{detail}</div><div className="flex justify-between gap-2"><Button variant="secondary" onClick={onEdit}><Edit3 className="h-4 w-4" />Edit</Button><Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete"><Trash2 className="h-4 w-4 text-danger" /></Button></div></CardContent></Card>; }
function ProfileDrawer<T extends Record<string, unknown>>({ open, onClose, title, form, onSubmit, fields, submitLabel }: { open: boolean; onClose: () => void; title: string; form: any; onSubmit: (values: T) => void; fields: ReactNode; submitLabel: string }) { return <Drawer open={open} onClose={onClose} title={title} description="Configure profile details."><form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>{fields}<div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">{submitLabel}</Button></div></form></Drawer>; }
function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) { return <Label className="block space-y-2"><span>{label}</span>{children}<FieldError message={error} /></Label>; }
function PolicyCard({ title, detail }: { title: string; detail: string }) { return <div className="rounded-md border bg-background p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-muted text-muted-foreground"><UserCog className="h-4 w-4" /></div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-muted-foreground">{detail}</p></div>; }
