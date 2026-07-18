import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { FieldError, Input, Label, Select } from "../components/ui/field";
import { createId, today } from "../lib/utils";
import type { Semester } from "../lib/types";

const semesterSchema = z.object({
  name: z.string().min(2, "Semester name is required"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  status: z.enum(["Active", "Inactive"]),
});

type SemesterForm = z.infer<typeof semesterSchema>;

type SemestersPageProps = {
  semesters: Semester[];
  onCreate: (semester: Semester) => void;
  onUpdate: (semester: Semester) => void;
  onDelete: (semesterId: string) => void;
};

export function SemestersPage({ semesters, onCreate, onUpdate, onDelete }: SemestersPageProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Semester | null>(null);
  const form = useForm<SemesterForm>({
    resolver: zodResolver(semesterSchema),
    defaultValues: { name: "", startDate: today(), endDate: today(), status: "Active" },
  });

  useEffect(() => {
    if (!drawerOpen) return;
    form.reset(editing ?? { name: "", startDate: today(), endDate: today(), status: "Active" });
  }, [drawerOpen, editing, form]);

  const submit = (values: SemesterForm) => {
    const semester: Semester = { id: editing?.id ?? createId("semester"), ...values };
    editing ? onUpdate(semester) : onCreate(semester);
    setDrawerOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (semester: Semester) => {
    setEditing(semester);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Marks Entry System</p>
          <h2 className="text-2xl font-semibold tracking-normal">Semesters</h2>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add semester
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {semesters.map((semester) => (
          <Card key={semester.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{semester.name}</CardTitle>
                  <CardDescription>{semester.startDate} to {semester.endDate}</CardDescription>
                </div>
                <Badge tone={semester.status === "Active" ? "green" : "neutral"}>{semester.status}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between gap-2">
                <Button variant="secondary" onClick={() => openEdit(semester)}>
                  <Edit3 className="h-4 w-4" />
                  Edit
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(semester.id)} aria-label="Delete semester">
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!semesters.length ? <div className="rounded-md border bg-card p-6 text-sm text-muted-foreground">No semesters created yet.</div> : null}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editing ? "Edit semester" : "Add semester"} description="Create academic terms for subjects and results.">
        <form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
          <Field label="Name" error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field>
          <Field label="Start date" error={form.formState.errors.startDate?.message}><Input type="date" {...form.register("startDate")} /></Field>
          <Field label="End date" error={form.formState.errors.endDate?.message}><Input type="date" {...form.register("endDate")} /></Field>
          <Field label="Status" error={form.formState.errors.status?.message}>
            <Select {...form.register("status")}><option>Active</option><option>Inactive</option></Select>
          </Field>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save semester" : "Create semester"}</Button>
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
