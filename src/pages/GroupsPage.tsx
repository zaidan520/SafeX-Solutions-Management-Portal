import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Edit3, Megaphone, Plus, Trash2, UserPlus, UsersRound } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Drawer } from "../components/ui/drawer";
import { EmptyState } from "../components/ui/empty-state";
import { FieldError, Input, Label, Select, Textarea } from "../components/ui/field";
import { createId, formatDate, today } from "../lib/utils";
import type { Announcement, Candidate, Group, Mentor } from "../lib/types";

const groupSchema = z.object({
  name: z.string().min(2, "Group name is required."),
  track: z.string().min(2, "Track is required."),
  mentorId: z.string().min(1, "Select a mentor."),
  startDate: z.string().min(1, "Start date is required."),
  endDate: z.string().min(1, "End date is required."),
});

const announcementSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters."),
  body: z.string().min(8, "Announcement body must be at least 8 characters."),
});

type GroupForm = z.infer<typeof groupSchema>;
type AnnouncementForm = z.infer<typeof announcementSchema>;

type GroupsPageProps = {
  groups: Group[];
  candidates: Candidate[];
  mentors: Mentor[];
  announcements: Announcement[];
  onCreateGroup: (group: Group) => void;
  onUpdateGroup: (group: Group) => void;
  onDeleteGroup: (groupId: string) => void;
  onAddMember: (groupId: string, candidateId: string) => void;
  onRemoveMember: (groupId: string, candidateId: string) => void;
  onToggleAttendance: (groupId: string, candidateId: string) => void;
  onCreateAnnouncement: (announcement: Announcement) => void;
  onDeleteAnnouncement: (announcementId: string) => void;
};

export function GroupsPage({
  groups,
  candidates,
  mentors,
  announcements,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onAddMember,
  onRemoveMember,
  onToggleAttendance,
  onCreateAnnouncement,
  onDeleteAnnouncement,
}: GroupsPageProps) {
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id ?? "");
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [memberToAdd, setMemberToAdd] = useState("");

  const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? groups[0];
  const editingGroup = groups.find((group) => group.id === editingGroupId);

  useEffect(() => {
    if (!selectedGroup && groups[0]) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroup]);

  const groupForm = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: getGroupDefaults(mentors[0]?.id ?? ""),
  });

  const announcementForm = useForm<AnnouncementForm>({
    resolver: zodResolver(announcementSchema),
    defaultValues: { title: "", body: "" },
  });

  useEffect(() => {
    groupForm.reset(editingGroup ? normalizeGroup(editingGroup) : getGroupDefaults(mentors[0]?.id ?? ""));
  }, [editingGroup, drawerOpen, mentors, groupForm]);

  const selectedMembers = useMemo(() => {
    if (!selectedGroup) {
      return [];
    }

    return selectedGroup.memberIds
      .map((memberId) => candidates.find((candidate) => candidate.id === memberId))
      .filter(Boolean) as Candidate[];
  }, [candidates, selectedGroup]);

  const availableCandidates = candidates.filter(
    (candidate) => !selectedGroup?.memberIds.includes(candidate.id),
  );

  const selectedAnnouncements = announcements.filter(
    (announcement) => announcement.groupId === selectedGroup?.id,
  );

  const submitGroup = (values: GroupForm) => {
    const payload: Group = {
      id: editingGroup?.id ?? createId("group"),
      ...values,
      memberIds: editingGroup?.memberIds ?? [],
      attendance: editingGroup?.attendance ?? {},
    };

    if (editingGroup) {
      onUpdateGroup(payload);
    } else {
      onCreateGroup(payload);
      setSelectedGroupId(payload.id);
    }

    setDrawerOpen(false);
  };

  const submitAnnouncement = (values: AnnouncementForm) => {
    if (!selectedGroup) {
      return;
    }

    onCreateAnnouncement({
      id: createId("announcement"),
      groupId: selectedGroup.id,
      title: values.title,
      body: values.body,
      createdAt: today(),
    });
    announcementForm.reset({ title: "", body: "" });
  };

  const openNewGroup = () => {
    setEditingGroupId(null);
    setDrawerOpen(true);
  };

  const openEditGroup = (groupId: string) => {
    setEditingGroupId(groupId);
    setDrawerOpen(true);
  };

  const groupDrawer = (
    <Drawer
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      title={editingGroup ? "Edit group" : "Create group"}
      description="Set the track, mentor, and internship window."
    >
      <form className="space-y-4" onSubmit={groupForm.handleSubmit(submitGroup)}>
        <Field label="Group name" error={groupForm.formState.errors.name?.message}>
          <Input {...groupForm.register("name")} />
        </Field>
        <Field label="Track" error={groupForm.formState.errors.track?.message}>
          <Input {...groupForm.register("track")} />
        </Field>
        <Field label="Mentor" error={groupForm.formState.errors.mentorId?.message}>
          <Select {...groupForm.register("mentorId")}>
            {mentors.map((mentor) => (
              <option key={mentor.id} value={mentor.id}>
                {mentor.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date" error={groupForm.formState.errors.startDate?.message}>
            <Input type="date" {...groupForm.register("startDate")} />
          </Field>
          <Field label="End date" error={groupForm.formState.errors.endDate?.message}>
            <Input type="date" {...groupForm.register("endDate")} />
          </Field>
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">{editingGroup ? "Save group" : "Create group"}</Button>
        </div>
      </form>
    </Drawer>
  );

  if (!groups.length) {
    return (
      <>
        <EmptyState
          icon={<UsersRound className="h-5 w-5" />}
          title="Create your first cohort"
          description="Groups organize candidates into mentor-led tracks with announcements and attendance."
          action={<Button onClick={openNewGroup}>Create group</Button>}
        />
        {groupDrawer}
      </>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{groups.length} active cohorts</p>
            <h2 className="text-2xl font-semibold tracking-normal">Groups</h2>
          </div>
          <Button size="sm" onClick={openNewGroup}>
            <Plus className="h-4 w-4" />
            Group
          </Button>
        </div>
        <div className="grid gap-3">
          {groups.map((group) => {
            const mentor = mentors.find((item) => item.id === group.mentorId);
            const selected = group.id === selectedGroup?.id;

            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroupId(group.id)}
                className={`rounded-lg border bg-card p-4 text-left shadow-sm transition ${
                  selected ? "border-accent ring-2 ring-accent/20" : "hover:border-accent/60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{group.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{group.track}</p>
                  </div>
                  <Badge tone="blue">{group.memberIds.length}</Badge>
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatDate(group.startDate)} to {formatDate(group.endDate)}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Mentor: {mentor?.name ?? "Unassigned"}</p>
              </button>
            );
          })}
        </div>
      </section>

      {selectedGroup ? (
        <section className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <CardTitle className="text-xl">{selectedGroup.name}</CardTitle>
                <CardDescription>{selectedGroup.track}</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => openEditGroup(selectedGroup.id)}>
                  <Edit3 className="h-4 w-4" />
                  Edit
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDeleteGroup(selectedGroup.id)} aria-label="Delete group">
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <MiniMetric label="Members" value={selectedGroup.memberIds.length} />
              <MiniMetric
                label="Attendance"
                value={`${Math.round((Object.values(selectedGroup.attendance).filter(Boolean).length / Math.max(selectedGroup.memberIds.length, 1)) * 100)}%`}
              />
              <MiniMetric label="Announcements" value={selectedAnnouncements.length} />
            </CardContent>
          </Card>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]">
            <Card>
              <CardHeader>
                <CardTitle>Members and attendance</CardTitle>
                <CardDescription>Toggle today’s attendance and keep group membership aligned.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Select value={memberToAdd} onChange={(event) => setMemberToAdd(event.target.value)}>
                    <option value="">Select candidate</option>
                    {availableCandidates.map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.name}
                      </option>
                    ))}
                  </Select>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (memberToAdd) {
                        onAddMember(selectedGroup.id, memberToAdd);
                        setMemberToAdd("");
                      }
                    }}
                  >
                    <UserPlus className="h-4 w-4" />
                    Add
                  </Button>
                </div>

                <div className="space-y-3">
                  {selectedMembers.map((candidate) => (
                    <div key={candidate.id} className="flex items-center justify-between gap-3 rounded-md border bg-background p-3">
                      <div>
                        <p className="font-semibold">{candidate.name}</p>
                        <p className="text-xs text-muted-foreground">{candidate.program}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedGroup.attendance[candidate.id])}
                            onChange={() => onToggleAttendance(selectedGroup.id, candidate.id)}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                          Present
                        </label>
                        <Button variant="ghost" size="icon" onClick={() => onRemoveMember(selectedGroup.id, candidate.id)} aria-label="Remove member">
                          <Trash2 className="h-4 w-4 text-danger" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {!selectedMembers.length ? (
                    <div className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
                      This group has no members yet.
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Announcements</CardTitle>
                <CardDescription>Messages are scoped to the selected group.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form className="space-y-3" onSubmit={announcementForm.handleSubmit(submitAnnouncement)}>
                  <Field label="Title" error={announcementForm.formState.errors.title?.message}>
                    <Input {...announcementForm.register("title")} />
                  </Field>
                  <Field label="Message" error={announcementForm.formState.errors.body?.message}>
                    <Textarea {...announcementForm.register("body")} />
                  </Field>
                  <Button type="submit" className="w-full">
                    <Megaphone className="h-4 w-4" />
                    Publish
                  </Button>
                </form>
                <div className="space-y-3">
                  {selectedAnnouncements.map((announcement) => (
                    <div key={announcement.id} className="rounded-md border bg-background p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{announcement.title}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{announcement.body}</p>
                          <p className="mt-2 text-xs text-muted-foreground">{formatDate(announcement.createdAt)}</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteAnnouncement(announcement.id)} aria-label="Delete announcement">
                          <Trash2 className="h-4 w-4 text-danger" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      ) : null}

      {groupDrawer}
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

function MiniMetric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border bg-background p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function getGroupDefaults(mentorId: string): GroupForm {
  return {
    name: "",
    track: "",
    mentorId,
    startDate: today(),
    endDate: today(),
  };
}

function normalizeGroup(group: Group): GroupForm {
  return {
    name: group.name,
    track: group.track,
    mentorId: group.mentorId,
    startDate: group.startDate,
    endDate: group.endDate,
  };
}
