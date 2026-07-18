import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import type { Candidate, Group, InternshipTask, Mentor } from "../lib/types";

type ReportsPageProps = {
  candidates: Candidate[];
  groups: Group[];
  tasks: InternshipTask[];
  mentors: Mentor[];
};

export function ReportsPage({ candidates, groups, tasks, mentors }: ReportsPageProps) {
  const groupPerformance = groups.map((group) => {
    const members = candidates.filter((candidate) => group.memberIds.includes(candidate.id));
    const score = Math.round(
      members.reduce((sum, candidate) => sum + candidate.score, 0) / Math.max(members.length, 1),
    );
    const attendance = Math.round(
      members.reduce((sum, candidate) => sum + candidate.attendanceRate, 0) / Math.max(members.length, 1),
    );

    return {
      group: group.name.replace(" Cohort", ""),
      score,
      attendance,
      members: members.length,
    };
  });

  const statusRows = ["Applied", "Interviewing", "Shortlisted", "Active", "Completed", "Rejected"].map(
    (status) => ({
      status,
      count: candidates.filter((candidate) => candidate.status === status).length,
    }),
  );

  const mentorRows = mentors.map((mentor) => {
    const assigned = candidates.filter((candidate) => candidate.mentorId === mentor.id);
    const completed = tasks.filter(
      (task) => assigned.some((candidate) => candidate.id === task.assigneeId) && task.status === "Completed",
    ).length;

    return {
      mentor: mentor.name,
      expertise: mentor.expertise,
      assigned: assigned.length,
      capacity: mentor.capacity,
      completed,
      load: Math.round((assigned.length / Math.max(mentor.capacity, 1)) * 100),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Performance intelligence</p>
        <h2 className="text-2xl font-semibold tracking-normal">Reports</h2>
      </div>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Group performance</CardTitle>
            <CardDescription>Average score and attendance by cohort.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groupPerformance} margin={{ left: -24, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="group" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="score" fill="#1E4FD8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="attendance" fill="#15a36b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Candidate status mix</CardTitle>
            <CardDescription>Pipeline distribution across lifecycle stages.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={statusRows} margin={{ left: -24, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="status" tickLine={false} axisLine={false} interval={0} angle={-18} textAnchor="end" height={64} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Line type="monotone" dataKey="count" stroke="#3FA9F5" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Mentor load table</CardTitle>
          <CardDescription>Capacity, assignment load, and completed work per mentor.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="border-b pb-3">Mentor</th>
                  <th className="border-b pb-3">Expertise</th>
                  <th className="border-b pb-3">Assigned</th>
                  <th className="border-b pb-3">Capacity</th>
                  <th className="border-b pb-3">Completed tasks</th>
                  <th className="border-b pb-3">Load</th>
                </tr>
              </thead>
              <tbody>
                {mentorRows.map((row) => (
                  <tr key={row.mentor}>
                    <td className="border-b py-4 font-semibold">{row.mentor}</td>
                    <td className="border-b py-4">{row.expertise}</td>
                    <td className="border-b py-4">{row.assigned}</td>
                    <td className="border-b py-4">{row.capacity}</td>
                    <td className="border-b py-4">{row.completed}</td>
                    <td className="border-b py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-32 rounded-full bg-muted">
                          <div className="h-2 rounded-full bg-[linear-gradient(135deg,#1E4FD8,#3FA9F5)]" style={{ width: `${Math.min(row.load, 100)}%` }} />
                        </div>
                        <Badge tone={row.load > 90 ? "red" : row.load > 70 ? "amber" : "green"}>{row.load}%</Badge>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
