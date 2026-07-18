import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Plus, Search, Trash2, UserRound } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { EmptyState } from "../components/ui/empty-state";
import { FieldError, Input, Label, Select, Textarea } from "../components/ui/field";
import { createId, formatDate, today } from "../lib/utils";
import type { Candidate, CandidateStatus, Group, Mentor } from "../lib/types";

const statuses: CandidateStatus[] = [
  "Applied",
  "Interviewing",
  "Shortlisted",
  "Active",
  "Completed",
  "Rejected",
];

const candidateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Enter a valid email address."),
  phone: z.string().min(7, "Enter a reachable phone number."),
  university: z.string().min(2, "University is required."),
  program: z.string().min(2, "Program is required."),
  status: z.enum(["Applied", "Interviewing", "Shortlisted", "Active", "Completed", "Rejected"]),
  mentorId: z.string().optional(),
  groupId: z.string().optional(),
  score: z.coerce.number().min(0, "Score cannot be below 0.").max(100, "Score cannot exceed 100."),
  attendanceRate: z.coerce
    .number()
    .min(0, "Attendance cannot be below 0.")
    .max(100, "Attendance cannot exceed 100."),
  joinedAt: z.string().min(1, "Join date is required."),
  notes: z.string().max(600, "Notes must stay under 600 characters."),
});

type CandidateForm = z.infer<typeof candidateSchema>;

type CandidatesPageProps = {
  candidates: Candidate[];
  mentors: Mentor[];
  groups: Group[];
  onCreate: (candidate: Candidate) => void;
  onUpdate: (candidate: Candidate) => void;
  onDelete: (candidateId: string) => void;
};

const statusTone: Record<CandidateStatus, "neutral" | "blue" | "green" | "amber" | "red"> = {
  Applied: "neutral",
  Interviewing: "amber",
  Shortlisted: "blue",
  Active: "green",
  Completed: "green",
  Rejected: "red",
};

export function CandidatesPage({
  candidates,
  mentors,
  groups,
  onCreate,
  onUpdate,
  onDelete,
}: CandidatesPageProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<CandidateStatus | "All">("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const editingCandidate = candidates.find((candidate) => candidate.id === editingId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CandidateForm>({
    resolver: zodResolver(candidateSchema),
    defaultValues: getCandidateDefaults(),
  });

  useEffect(() => {
    reset(editingCandidate ? normalizeCandidate(editingCandidate) : getCandidateDefaults());
  }, [editingCandidate, reset, drawerOpen]);

  const filteredCandidates = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return candidates.filter((candidate) => {
      const matchesQuery =
        !normalized ||
        [candidate.name, candidate.email, candidate.university, candidate.program]
          .join(" ")
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = status === "All" || candidate.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [candidates, query, status]);

  const openNew = () => {
    setEditingId(null);
    setDrawerOpen(true);
  };

  const openEdit = (candidateId: string) => {
    setEditingId(candidateId);
    setDrawerOpen(true);
  };

  const onSubmit = (values: CandidateForm) => {
    const payload: Candidate = {
      id: editingCandidate?.id ?? createId("candidate"),
      ...values,
      mentorId: values.mentorId || undefined,
      groupId: values.groupId || undefined,
      notes: values.notes.trim(),
    };

    if (editingCandidate) {
      onUpdate(payload);
    } else {
      onCreate(payload);
    }

    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{candidates.length} internship profiles</p>
          <h2 className="text-2xl font-semibold tracking-normal">Candidate pipeline</h2>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Add candidate
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <CardTitle>All candidates</CardTitle>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,260px)_160px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search candidates"
                className="pl-9"
              />
            </div>
            <Select value={status} onChange={(event) => setStatus(event.target.value as CandidateStatus | "All")}>
              <option value="All">All statuses</option>
              {statuses.map((candidateStatus) => (
                <option key={candidateStatus} value={candidateStatus}>
                  {candidateStatus}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredCandidates.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                    <th className="border-b pb-3 font-semibold">Candidate</th>
                    <th className="border-b pb-3 font-semibold">Program</th>
                    <th className="border-b pb-3 font-semibold">Status</th>
                    <th className="border-b pb-3 font-semibold">Mentor</th>
                    <th className="border-b pb-3 font-semibold">Group</th>
                    <th className="border-b pb-3 font-semibold">Score</th>
                    <th className="border-b pb-3 font-semibold">Attendance</th>
                    <th className="border-b pb-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidates.map((candidate) => {
                    const mentor = mentors.find((item) => item.id === candidate.mentorId);
                    const group = groups.find((item) => item.id === candidate.groupId);

                    return (
                      <tr key={candidate.id} className="group">
                        <td className="border-b py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
                              <UserRound className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="font-semibold">{candidate.name}</p>
                              <p className="text-xs text-muted-foreground">{candidate.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="border-b py-4">
                          <p className="font-medium">{candidate.program}</p>
                          <p className="text-xs text-muted-foreground">{candidate.university}</p>
                        </td>
                        <td className="border-b py-4">
                          <Badge tone={statusTone[candidate.status]}>{candidate.status}</Badge>
                        </td>
                        <td className="border-b py-4">{mentor?.name ?? "Unassigned"}</td>
                        <td className="border-b py-4">{group?.name ?? "Unassigned"}</td>
                        <td className="border-b py-4 font-semibold">{candidate.score}%</td>
                        <td className="border-b py-4">{candidate.attendanceRate}%</td>
                        <td className="border-b py-4">
                          <div className="flex justify-end gap-2">
                            <Button variant="secondary" size="sm" onClick={() => openEdit(candidate.id)}>
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => onDelete(candidate.id)} aria-label="Delete candidate">
                              <Trash2 className="h-4 w-4 text-danger" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={<UserRound className="h-5 w-5" />}
              title="No candidates match your filters"
              description="Adjust the search or add a new candidate profile to keep the pipeline moving."
              action={<Button onClick={openNew}>Add candidate</Button>}
            />
          )}
        </CardContent>
      </Card>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingCandidate ? "Edit candidate" : "Add candidate"}
        description={editingCandidate ? `Joined ${formatDate(editingCandidate.joinedAt)}` : "Create a persistent candidate profile."}
      >
        <form className="space-y-5" id="candidate-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={errors.name?.message}>
              <Input {...register("name")} />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <Input type="email" {...register("email")} />
            </Field>
            <Field label="Phone" error={errors.phone?.message}>
              <Input {...register("phone")} />
            </Field>
            <Field label="University" error={errors.university?.message}>
              <Input {...register("university")} />
            </Field>
            <Field label="Program" error={errors.program?.message}>
              <Input {...register("program")} />
            </Field>
            <Field label="Status" error={errors.status?.message}>
              <Select {...register("status")}>
                {statuses.map((candidateStatus) => (
                  <option key={candidateStatus} value={candidateStatus}>
                    {candidateStatus}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Mentor" error={errors.mentorId?.message}>
              <Select {...register("mentorId")}>
                <option value="">Unassigned</option>
                {mentors.map((mentor) => (
                  <option key={mentor.id} value={mentor.id}>
                    {mentor.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Group" error={errors.groupId?.message}>
              <Select {...register("groupId")}>
                <option value="">Unassigned</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Score" error={errors.score?.message}>
              <Input type="number" min={0} max={100} {...register("score")} />
            </Field>
            <Field label="Attendance rate" error={errors.attendanceRate?.message}>
              <Input type="number" min={0} max={100} {...register("attendanceRate")} />
            </Field>
            <Field label="Join date" error={errors.joinedAt?.message}>
              <Input type="date" {...register("joinedAt")} />
            </Field>
          </div>
          <Field label="Notes" error={errors.notes?.message}>
            <Textarea {...register("notes")} />
          </Field>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingCandidate ? "Save changes" : "Create candidate"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <Label className="block space-y-2">
      <span>{label}</span>
      {children}
      <FieldError message={error} />
    </Label>
  );
}

function getCandidateDefaults(): CandidateForm {
  return {
    name: "",
    email: "",
    phone: "",
    university: "",
    program: "",
    status: "Applied",
    mentorId: "",
    groupId: "",
    score: 70,
    attendanceRate: 85,
    joinedAt: today(),
    notes: "",
  };
}

function normalizeCandidate(candidate: Candidate): CandidateForm {
  return {
    ...candidate,
    mentorId: candidate.mentorId ?? "",
    groupId: candidate.groupId ?? "",
  };
}
