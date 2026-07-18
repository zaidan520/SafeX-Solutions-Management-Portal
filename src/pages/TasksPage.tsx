import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, CalendarClock, Edit3, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { EmptyState } from "../components/ui/empty-state";
import { FieldError, Input, Label, Select, Textarea } from "../components/ui/field";
import { createId, formatDate, today } from "../lib/utils";
import type { Candidate, Group, InternshipTask, TaskPriority, TaskStatus } from "../lib/types";

const taskStatuses: TaskStatus[] = ["To Do", "In Progress", "Completed"];
const priorities: TaskPriority[] = ["Low", "Medium", "High"];

const taskSchema = z.object({
  title: z.string().min(3, "Task title must be at least 3 characters."),
  description: z.string().min(8, "Description must be at least 8 characters."),
  assigneeId: z.string().min(1, "Select an assignee."),
  groupId: z.string().min(1, "Select a group."),
  status: z.enum(["To Do", "In Progress", "Completed"]),
  priority: z.enum(["Low", "Medium", "High"]),
  dueDate: z.string().min(1, "Due date is required."),
});

type TaskForm = z.infer<typeof taskSchema>;

type TasksPageProps = {
  tasks: InternshipTask[];
  candidates: Candidate[];
  groups: Group[];
  onCreate: (task: InternshipTask) => void;
  onUpdate: (task: InternshipTask) => void;
  onDelete: (taskId: string) => void;
};

const priorityTone: Record<TaskPriority, "green" | "amber" | "red"> = {
  Low: "green",
  Medium: "amber",
  High: "red",
};

export function TasksPage({ tasks, candidates, groups, onCreate, onUpdate, onDelete }: TasksPageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const editingTask = tasks.find((task) => task.id === editingId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskForm>({
    resolver: zodResolver(taskSchema),
    defaultValues: getTaskDefaults(candidates[0]?.id ?? "", groups[0]?.id ?? ""),
  });

  useEffect(() => {
    reset(editingTask ? normalizeTask(editingTask) : getTaskDefaults(candidates[0]?.id ?? "", groups[0]?.id ?? ""));
  }, [editingTask, drawerOpen, candidates, groups, reset]);

  const openNew = () => {
    setEditingId(null);
    setDrawerOpen(true);
  };

  const openEdit = (taskId: string) => {
    setEditingId(taskId);
    setDrawerOpen(true);
  };

  const submitTask = (values: TaskForm) => {
    const payload: InternshipTask = {
      id: editingTask?.id ?? createId("task"),
      ...values,
      createdAt: editingTask?.createdAt ?? today(),
    };

    if (editingTask) {
      onUpdate(payload);
    } else {
      onCreate(payload);
    }

    setDrawerOpen(false);
  };

  const moveTask = (task: InternshipTask, direction: -1 | 1) => {
    const nextIndex = taskStatuses.indexOf(task.status) + direction;
    const nextStatus = taskStatuses[nextIndex];
    if (nextStatus) {
      onUpdate({ ...task, status: nextStatus });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{tasks.length} assignments in motion</p>
          <h2 className="text-2xl font-semibold tracking-normal">Tasks</h2>
        </div>
        <Button onClick={openNew} disabled={!candidates.length || !groups.length}>
          <Plus className="h-4 w-4" />
          Add task
        </Button>
      </div>

      {!tasks.length ? (
        <EmptyState
          icon={<CalendarClock className="h-5 w-5" />}
          title="No tasks yet"
          description="Create assignments for candidates and move them through the workflow."
          action={<Button onClick={openNew}>Add task</Button>}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {taskStatuses.map((status) => {
            const columnTasks = tasks.filter((task) => task.status === status);

            return (
              <Card key={status} className="min-h-[520px]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{status}</CardTitle>
                    <Badge tone={status === "Completed" ? "green" : status === "In Progress" ? "blue" : "neutral"}>
                      {columnTasks.length}
                    </Badge>
                  </div>
                  <CardDescription>{getColumnDescription(status)}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {columnTasks.map((task) => {
                    const candidate = candidates.find((item) => item.id === task.assigneeId);
                    const group = groups.find((item) => item.id === task.groupId);

                    return (
                      <article key={task.id} className="rounded-lg border bg-background p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold">{task.title}</h3>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">{task.description}</p>
                          </div>
                          <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>
                        </div>
                        <div className="mt-4 grid gap-2 text-xs text-muted-foreground">
                          <span>Assignee: {candidate?.name ?? "Unassigned"}</span>
                          <span>Group: {group?.name ?? "Unassigned"}</span>
                          <span>Due: {formatDate(task.dueDate)}</span>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex gap-2">
                            <Button variant="secondary" size="icon" onClick={() => moveTask(task, -1)} disabled={status === "To Do"} aria-label="Move task backward">
                              <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <Button variant="secondary" size="icon" onClick={() => moveTask(task, 1)} disabled={status === "Completed"} aria-label="Move task forward">
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(task.id)} aria-label="Edit task">
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => onDelete(task.id)} aria-label="Delete task">
                              <Trash2 className="h-4 w-4 text-danger" />
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {!columnTasks.length ? (
                    <div className="rounded-md border border-dashed bg-background p-6 text-center text-sm text-muted-foreground">
                      No tasks in this stage.
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTask ? "Edit task" : "Add task"}
        description="Assign work to a candidate and track it through the board."
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitTask)}>
          <Field label="Title" error={errors.title?.message}>
            <Input {...register("title")} />
          </Field>
          <Field label="Description" error={errors.description?.message}>
            <Textarea {...register("description")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Assignee" error={errors.assigneeId?.message}>
              <Select {...register("assigneeId")}>
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Group" error={errors.groupId?.message}>
              <Select {...register("groupId")}>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status" error={errors.status?.message}>
              <Select {...register("status")}>
                {taskStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" error={errors.priority?.message}>
              <Select {...register("priority")}>
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Due date" error={errors.dueDate?.message}>
              <Input type="date" {...register("dueDate")} />
            </Field>
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingTask ? "Save task" : "Create task"}</Button>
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

function getColumnDescription(status: TaskStatus) {
  if (status === "To Do") {
    return "Queued work ready for assignment.";
  }

  if (status === "In Progress") {
    return "Active work owned by interns.";
  }

  return "Reviewed and accepted work.";
}

function getTaskDefaults(assigneeId: string, groupId: string): TaskForm {
  return {
    title: "",
    description: "",
    assigneeId,
    groupId,
    status: "To Do",
    priority: "Medium",
    dueDate: today(),
  };
}

function normalizeTask(task: InternshipTask): TaskForm {
  return {
    title: task.title,
    description: task.description,
    assigneeId: task.assigneeId,
    groupId: task.groupId,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
  };
}
