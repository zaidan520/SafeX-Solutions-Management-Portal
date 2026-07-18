import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Megaphone,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReactNode } from "react";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { formatDate } from "../lib/utils";
import type { Announcement, Candidate, Group, InternshipTask, Mentor, TaskStatus } from "../lib/types";

type DashboardPageProps = {
  candidates: Candidate[];
  groups: Group[];
  tasks: InternshipTask[];
  announcements: Announcement[];
  mentors: Mentor[];
};

const taskColors: Record<TaskStatus, string> = {
  "To Do": "#8b9aa5",
  "In Progress": "#3FA9F5",
  Completed: "#15a36b",
};

export function DashboardPage({
  candidates,
  groups,
  tasks,
  announcements,
  mentors,
}: DashboardPageProps) {
  const activeCandidates = candidates.filter((candidate) => candidate.status === "Active").length;
  const completedTasks = tasks.filter((task) => task.status === "Completed").length;
  const averageScore = Math.round(
    candidates.reduce((total, candidate) => total + candidate.score, 0) / Math.max(candidates.length, 1),
  );
  const completionRate = Math.round((completedTasks / Math.max(tasks.length, 1)) * 100);

  const groupChartData = groups.map((group) => ({
    name: group.name.replace(" Cohort", ""),
    members: group.memberIds.length,
    attendance: Math.round(
      (Object.values(group.attendance).filter(Boolean).length / Math.max(group.memberIds.length, 1)) * 100,
    ),
  }));

  const taskChartData = (["To Do", "In Progress", "Completed"] as TaskStatus[]).map((status) => ({
    name: status,
    value: tasks.filter((task) => task.status === status).length,
  }));

  const activityFeed = [
    ...tasks.slice(0, 4).map((task) => ({
      id: task.id,
      icon: <ClipboardList className="h-4 w-4" />,
      title: task.title,
      detail: `${task.status} by ${formatDate(task.dueDate)}`,
    })),
    ...announcements.slice(0, 3).map((announcement) => ({
      id: announcement.id,
      icon: <Megaphone className="h-4 w-4" />,
      title: announcement.title,
      detail: formatDate(announcement.createdAt),
    })),
  ].slice(0, 6);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Active interns" value={activeCandidates} detail={`${candidates.length} total candidates`} icon={<UsersRound />} />
        <StatCard title="Task completion" value={`${completionRate}%`} detail={`${completedTasks} of ${tasks.length} completed`} icon={<CheckCircle2 />} />
        <StatCard title="Average score" value={`${averageScore}%`} detail="Across current pipeline" icon={<TrendingUp />} />
        <StatCard title="Mentor capacity" value={mentors.reduce((sum, mentor) => sum + mentor.capacity, 0)} detail={`${mentors.length} mentors available`} icon={<Activity />} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Cohort health</CardTitle>
            <CardDescription>Members and same-day attendance by group.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groupChartData} margin={{ left: -24, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(63,169,245,0.08)" }}
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="members" name="Members" fill="#1E4FD8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="attendance" name="Attendance %" fill="#3FA9F5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Task mix</CardTitle>
            <CardDescription>Current Kanban distribution.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={taskChartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={4}>
                    {taskChartData.map((entry) => (
                      <Cell key={entry.name} fill={taskColors[entry.name as TaskStatus]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid gap-2">
              {taskChartData.map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm">
                  <span>{item.name}</span>
                  <Badge>{item.value}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Activity feed</CardTitle>
            <CardDescription>Recent tasks and announcements.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activityFeed.map((item) => (
              <div key={item.id} className="flex gap-3 rounded-md border bg-background p-3">
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  {item.icon}
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pipeline snapshot</CardTitle>
            <CardDescription>Top candidates by score and attendance.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  <tr>
                    <th className="border-b pb-3">Candidate</th>
                    <th className="border-b pb-3">Status</th>
                    <th className="border-b pb-3">Score</th>
                    <th className="border-b pb-3">Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {[...candidates]
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 5)
                    .map((candidate) => (
                      <tr key={candidate.id}>
                        <td className="border-b py-3">
                          <p className="font-semibold">{candidate.name}</p>
                          <p className="text-xs text-muted-foreground">{candidate.program}</p>
                        </td>
                        <td className="border-b py-3">{candidate.status}</td>
                        <td className="border-b py-3 font-semibold">{candidate.score}%</td>
                        <td className="border-b py-3">{candidate.attendanceRate}%</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: string | number;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-normal">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[linear-gradient(135deg,#1E4FD8,#3FA9F5)] text-white [&>svg]:h-5 [&>svg]:w-5">
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
