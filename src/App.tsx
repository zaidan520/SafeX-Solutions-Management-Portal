import { useEffect } from "react";
import { AppLayout } from "./components/layout/AppLayout";
import { AuthGate } from "./features/auth/AuthGate";
import { AuthProvider, useAuth } from "./features/auth/AuthContext";
import { useAnnouncements } from "./features/announcements/useAnnouncements";
import { useCandidates } from "./features/candidates/useCandidates";
import { useGroups } from "./features/groups/useGroups";
import { useMentors } from "./features/mentors/useMentors";
import { useApiResource } from "./features/marks/useApiResource";
import { useAttendance } from "./features/marks/useAttendance";
import { useResults } from "./features/marks/useResults";
import { useTasks } from "./features/tasks/useTasks";
import { useUsers } from "./features/users/useUsers";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useTheme } from "./hooks/useTheme";
import { AttendancePage } from "./pages/AttendancePage";
import { CandidatesPage } from "./pages/CandidatesPage";
import { DashboardPage } from "./pages/DashboardPage";
import { GroupsPage } from "./pages/GroupsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { ResultsPage } from "./pages/ResultsPage";
import { SemestersPage } from "./pages/SemestersPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SubjectsPage } from "./pages/SubjectsPage";
import { TasksPage } from "./pages/TasksPage";
import { UserManagementPage } from "./pages/UserManagementPage";
import { apiBaseUrl } from "./lib/api";
import {
  normalizeSemester,
  normalizeStudent,
  normalizeSubject,
  normalizeTeacher,
} from "./lib/apiTransforms";
import type {
  Announcement,
  Candidate,
  Group,
  InternshipTask,
  Mentor,
  PageKey,
  ResultRecord,
  Role,
  Semester,
  Student,
  Subject,
  Teacher,
} from "./lib/types";

const pagesByRole: Record<Role, PageKey[]> = {
  SuperAdmin: [
    "dashboard",
    "candidates",
    "groups",
    "tasks",
    "reports",
    "attendance",
    "results",
    "semesters",
    "subjects",
    "settings",
    "user-management",
  ],
  Admin: [
    "dashboard",
    "candidates",
    "groups",
    "tasks",
    "reports",
    "attendance",
    "results",
    "semesters",
    "subjects",
    "settings",
  ],
  Mentor: ["dashboard", "candidates", "groups", "tasks", "reports"],
  Teacher: ["attendance"],
  Student: ["results"],
};

const defaultPageByRole: Record<Role, PageKey> = {
  SuperAdmin: "user-management",
  Admin: "dashboard",
  Mentor: "dashboard",
  Teacher: "attendance",
  Student: "results",
};

export default function App() {
  return (
    <AuthProvider>
      <AuthGate>
        <Workspace />
      </AuthGate>
    </AuthProvider>
  );
}

function Workspace() {
  const { role, token, user, isSuperAdmin, isAdmin, isTeacher, isStudent, createUser, signOut } = useAuth();
  const currentRole = role ?? "Mentor";
  const { theme, toggleTheme } = useTheme();
  const [activePage, setActivePage] = useLocalStorage<PageKey>("safex-active-page", defaultPageByRole[currentRole]);
  const [selectedResultStudentId, setSelectedResultStudentId] = useLocalStorage<string>("safex-results-student", "");

  const candidates = useCandidates(token);
  const groups = useGroups(token);
  const tasks = useTasks(token);
  const announcements = useAnnouncements(token);
  const mentors = useMentors(token);
  const teachers = useApiResource<Teacher>(isAdmin ? token : null, "/teachers", normalizeTeacher);
  const students = useApiResource<Student>(isAdmin || isTeacher ? token : null, "/students", normalizeStudent);
  const semesters = useApiResource<Semester>(isAdmin ? token : null, "/semesters", normalizeSemester);
  const subjects = useApiResource<Subject>(isAdmin || isTeacher ? token : null, "/subjects", normalizeSubject);
  const attendance = useAttendance(isAdmin || isTeacher ? token : null);
  const managedUsers = useUsers(isSuperAdmin ? token : null);
  const results = useResults(
    isAdmin || isStudent ? token : null,
    isAdmin ? selectedResultStudentId || undefined : undefined,
    isAdmin,
  );

  useEffect(() => {
    if (!pagesByRole[currentRole].includes(activePage)) {
      setActivePage(defaultPageByRole[currentRole]);
    }
  }, [activePage, currentRole, setActivePage]);

  const navigate = (page: PageKey) => {
    if (pagesByRole[currentRole].includes(page)) {
      setActivePage(page);
      return;
    }
    setActivePage(defaultPageByRole[currentRole]);
  };

  const createCandidate = async (candidate: Candidate) => {
    await candidates.create(candidate);
    await Promise.all([groups.refresh(), tasks.refresh()]);
  };

  const updateCandidate = async (candidate: Candidate) => {
    await candidates.replace(candidate);
    await Promise.all([groups.refresh(), tasks.refresh()]);
  };

  const deleteCandidate = async (candidateId: string) => {
    await candidates.remove(candidateId);
    await Promise.all([groups.refresh(), tasks.refresh()]);
  };

  const createGroup = async (group: Group) => {
    await groups.create(group);
    await candidates.refresh();
  };

  const updateGroup = async (group: Group) => {
    await groups.replace(group);
    await Promise.all([candidates.refresh(), tasks.refresh()]);
  };

  const deleteGroup = async (groupId: string) => {
    await groups.remove(groupId);
    await Promise.all([candidates.refresh(), tasks.refresh(), announcements.refresh()]);
  };

  const addMemberToGroup = async (groupId: string, candidateId: string) => {
    await groups.addMember(groupId, candidateId);
    await candidates.refresh();
  };

  const removeMemberFromGroup = async (groupId: string, candidateId: string) => {
    await groups.removeMember(groupId, candidateId);
    await candidates.refresh();
  };

  const toggleAttendance = async (groupId: string, candidateId: string) => {
    const group = groups.items.find((item) => item.id === groupId);
    await groups.setAttendance(groupId, candidateId, !group?.attendance[candidateId]);
  };

  const createTask = async (task: InternshipTask) => tasks.create(task);
  const updateTask = async (task: InternshipTask) => tasks.replace(task);
  const deleteTask = async (taskId: string) => tasks.remove(taskId);

  const createAnnouncement = async (announcement: Announcement) => announcements.create(announcement);
  const deleteAnnouncement = async (announcementId: string) => announcements.remove(announcementId);

  const createMentor = async (mentor: Mentor) => mentors.create(mentor);
  const updateMentor = async (mentor: Mentor) => mentors.replace(mentor);
  const deleteMentor = async (mentorId: string) => {
    await mentors.remove(mentorId);
    await Promise.all([candidates.refresh(), groups.refresh()]);
  };

  const createTeacher = async (teacher: Teacher) => {
    await teachers.create(teacher);
    await subjects.refresh();
  };
  const updateTeacher = async (teacher: Teacher) => {
    await teachers.replace(teacher);
    await subjects.refresh();
  };
  const deleteTeacher = async (teacherId: string) => {
    await teachers.remove(teacherId);
    await subjects.refresh();
  };

  const createStudent = async (student: Student) => {
    await students.create(student);
    await results.refresh();
  };
  const updateStudent = async (student: Student) => {
    await students.replace(student);
    await results.refresh();
  };
  const deleteStudent = async (studentId: string) => {
    await students.remove(studentId);
    if (selectedResultStudentId === studentId) {
      setSelectedResultStudentId("");
    }
    await results.refresh();
  };

  const createSemester = async (semester: Semester) => {
    await semesters.create(semester);
    await results.refresh();
  };
  const updateSemester = async (semester: Semester) => {
    await semesters.replace(semester);
    await results.refresh();
  };
  const deleteSemester = async (semesterId: string) => {
    await semesters.remove(semesterId);
    await results.refresh();
  };

  const createSubject = async (subject: Subject) => {
    await subjects.create(subject);
    await results.refresh();
  };
  const updateSubject = async (subject: Subject) => {
    await subjects.replace(subject);
    await results.refresh();
  };
  const deleteSubject = async (subjectId: string) => {
    await subjects.remove(subjectId);
    await results.refresh();
  };

  const createResult = async (result: Omit<ResultRecord, "id" | "gpa">) => {
    await results.create(result);
  };
  const updateResult = async (result: ResultRecord) => {
    await results.replace(result);
  };
  const deleteResult = async (resultId: string) => {
    await results.remove(resultId);
  };

  const createAccount = async (account: {
    name: string;
    email: string;
    password: string;
    role: Role;
    active: boolean;
  }) => {
    await createUser(account);
    await Promise.all([mentors.refresh(), teachers.refresh(), students.refresh(), managedUsers.refresh()]);
  };

  const changeManagedUserRole = async (userId: string, nextRole: Role) => {
    await managedUsers.changeRole(userId, nextRole);
  };

  const changeManagedUserStatus = async (userId: string, active: boolean) => {
    await managedUsers.changeStatus(userId, active);
  };

  const downloadTranscript = async (studentId?: string) => {
    const targetStudentId = studentId || user?.id;

    if (!targetStudentId || !token) {
      return;
    }

    const response = await fetch(`${apiBaseUrl}/transcripts/${targetStudentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error("Failed to download transcript");
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `safex-transcript-${targetStudentId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const loading =
    candidates.loading ||
    groups.loading ||
    tasks.loading ||
    announcements.loading ||
    mentors.loading ||
    teachers.loading ||
    students.loading ||
    semesters.loading ||
    subjects.loading ||
    attendance.loading ||
    managedUsers.loading ||
    results.loading;
  const error =
    candidates.error ||
    groups.error ||
    tasks.error ||
    announcements.error ||
    mentors.error ||
    teachers.error ||
    students.error ||
    semesters.error ||
    subjects.error ||
    attendance.error ||
    managedUsers.error ||
    results.error;

  const renderPage = () => {
    switch (activePage) {
      case "candidates":
        return (
          <CandidatesPage
            candidates={candidates.items}
            mentors={mentors.items}
            groups={groups.items}
            onCreate={createCandidate}
            onUpdate={updateCandidate}
            onDelete={deleteCandidate}
          />
        );
      case "groups":
        return (
          <GroupsPage
            groups={groups.items}
            candidates={candidates.items}
            mentors={mentors.items}
            announcements={announcements.items}
            onCreateGroup={createGroup}
            onUpdateGroup={updateGroup}
            onDeleteGroup={deleteGroup}
            onAddMember={addMemberToGroup}
            onRemoveMember={removeMemberFromGroup}
            onToggleAttendance={toggleAttendance}
            onCreateAnnouncement={createAnnouncement}
            onDeleteAnnouncement={deleteAnnouncement}
          />
        );
      case "tasks":
        return (
          <TasksPage
            tasks={tasks.items}
            candidates={candidates.items}
            groups={groups.items}
            onCreate={createTask}
            onUpdate={updateTask}
            onDelete={deleteTask}
          />
        );
      case "reports":
        return (
          <ReportsPage
            candidates={candidates.items}
            groups={groups.items}
            tasks={tasks.items}
            mentors={mentors.items}
          />
        );
      case "attendance":
        return (
          <AttendancePage
            subjects={subjects.items}
            students={attendance.students}
            records={attendance.records}
            loading={attendance.loading}
            onLoad={attendance.load}
            onSave={attendance.save}
          />
        );
      case "results":
        return (
          <ResultsPage
            role={currentRole}
            students={students.items}
            semesters={semesters.items}
            subjects={subjects.items}
            selectedStudentId={isAdmin ? selectedResultStudentId : undefined}
            results={results.data}
            onSelectStudent={setSelectedResultStudentId}
            onCreateResult={createResult}
            onUpdateResult={updateResult}
            onDeleteResult={deleteResult}
            onDownloadTranscript={downloadTranscript}
          />
        );
      case "semesters":
        return (
          <SemestersPage
            semesters={semesters.items}
            onCreate={createSemester}
            onUpdate={updateSemester}
            onDelete={deleteSemester}
          />
        );
      case "subjects":
        return (
          <SubjectsPage
            subjects={subjects.items}
            semesters={semesters.items}
            teachers={teachers.items}
            onCreate={createSubject}
            onUpdate={updateSubject}
            onDelete={deleteSubject}
          />
        );
      case "settings":
        return (
          <SettingsPage
            mentors={mentors.items}
            candidates={candidates.items}
            teachers={teachers.items}
            students={students.items}
            semesters={semesters.items}
            subjects={subjects.items}
            onCreate={createMentor}
            onUpdate={updateMentor}
            onDelete={deleteMentor}
            onCreateUser={createAccount}
            onCreateTeacher={createTeacher}
            onUpdateTeacher={updateTeacher}
            onDeleteTeacher={deleteTeacher}
            onCreateStudent={createStudent}
            onUpdateStudent={updateStudent}
            onDeleteStudent={deleteStudent}
            onCreateSemester={createSemester}
            onUpdateSemester={updateSemester}
            onDeleteSemester={deleteSemester}
            onCreateSubject={createSubject}
            onUpdateSubject={updateSubject}
            onDeleteSubject={deleteSubject}
          />
        );
      case "user-management":
        return (
          <UserManagementPage
            users={managedUsers.items}
            currentUserId={user?.id}
            loading={managedUsers.loading}
            onChangeRole={changeManagedUserRole}
            onChangeStatus={changeManagedUserStatus}
          />
        );
      case "dashboard":
      default:
        return (
          <DashboardPage
            candidates={candidates.items}
            groups={groups.items}
            tasks={tasks.items}
            announcements={announcements.items}
            mentors={mentors.items}
          />
        );
    }
  };

  return (
    <AppLayout
      activePage={activePage}
      onNavigate={navigate}
      role={currentRole}
      isAdmin={isAdmin}
      theme={theme}
      onToggleTheme={toggleTheme}
      onSignOut={signOut}
    >
      {error ? (
        <div className="mb-4 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
        </div>
      ) : null}
      {loading ? (
        <div className="mb-4 rounded-md border bg-card px-4 py-3 text-sm text-muted-foreground">
          Syncing workspace data...
        </div>
      ) : null}
      {renderPage()}
    </AppLayout>
  );
}
