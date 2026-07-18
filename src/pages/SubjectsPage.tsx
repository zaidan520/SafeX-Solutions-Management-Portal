import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { FieldError, Input, Label, Select } from "../components/ui/field";
import { createId } from "../lib/utils";
import type { Semester, Subject, Teacher } from "../lib/types";

const subjectSchema = z.object({
  name: z.string().min(2, "Subject name is required"),
  code: z.string().min(2, "Subject code is required"),
  semesterId: z.string().min(1, "Select a semester"),
  assignedTeacherId: z.string().optional(),
});

type SubjectForm = z.infer<typeof subjectSchema>;

type SubjectsPageProps = {
  subjects: Subject[];
  semesters: Semester[];
  teachers: Teacher[];
  onCreate: (subject: Subject) => void;
  onUpdate: (subject: Subject) => void;
  onDelete: (subjectId: string) => void;
};

export function SubjectsPage({ subjects, semesters, teachers, onCreate, onUpdate, onDelete }: SubjectsPageProps) {
  const validSemesters = useMemo(
    () => semesters.filter((semester) => semester.name && semester.startDate && semester.endDate),
    [semesters],
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const form = useForm<SubjectForm>({
    resolver: zodResolver(subjectSchema),
    defaultValues: { name: "", code: "", semesterId: validSemesters[0]?.id ?? "", assignedTeacherId: "" },
  });

  useEffect(() => {
    if (!drawerOpen) return;
    form.reset(editing ?? { name: "", code: "", semesterId: validSemesters[0]?.id ?? "", assignedTeacherId: "" });
  }, [drawerOpen, editing, form, validSemesters]);

  const submit = (values: SubjectForm) => {
    const subject: Subject = {
      id: editing?.id ?? createId("subject"),
      name: values.name,
      code: values.code.toUpperCase(),
      semesterId: values.semesterId,
      assignedTeacherId: values.assignedTeacherId || undefined,
    };
    editing ? onUpdate(subject) : onCreate(subject);
    setDrawerOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Marks Entry System</p>
          <h2 className="text-2xl font-semibold tracking-normal">Subjects</h2>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add subject
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((subject) => {
          const semester = semesters.find((item) => item.id === subject.semesterId);
          const teacher = teachers.find((item) => item.id === subject.assignedTeacherId);
          return (
            <Card key={subject.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{subject.name}</CardTitle>
                    <CardDescription>{semester?.name ?? "No semester selected"}</CardDescription>
                  </div>
                  <Badge tone="blue">{subject.code}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">{teacher ? teacher.name : "Unassigned teacher"}</div>
                <div className="flex justify-between gap-2">
                  <Button variant="secondary" onClick={() => openEdit(subject)}>
                    <Edit3 className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onDelete(subject.id)} aria-label="Delete subject">
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!subjects.length ? <div className="rounded-md border bg-card p-6 text-sm text-muted-foreground">No subjects created yet.</div> : null}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? "Edit subject" : "Add subject"} description="Assign subjects to semesters and teachers.">
        <form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
          <Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field>
          <Field label="Code" error={form.formState.errors.code?.message}><Input {...form.register("code")} /></Field>
          <Field label="Semester" error={form.formState.errors.semesterId?.message}>
            <Select {...form.register("semesterId")}>
              <option value="">Select semester</option>
              {validSemesters.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  {semester.name} ({semester.startDate} to {semester.endDate})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Teacher" error={form.formState.errors.assignedTeacherId?.message}>
            <Select {...form.register("assignedTeacherId")}>
              <option value="">Unassigned</option>
              {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save subject" : "Create subject"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <Label className="block space-y-2">
      <span>{label}</span>
      {children}
      <FieldError message={error} />
    </Label>
  );
}
