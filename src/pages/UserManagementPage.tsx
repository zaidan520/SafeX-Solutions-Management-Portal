import { ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Select } from "../components/ui/field";
import type { ManagedUser, Role } from "../lib/types";

const roles: Role[] = ["SuperAdmin", "Admin", "Mentor", "Teacher", "Student"];

type UserManagementPageProps = {
  users: ManagedUser[];
  currentUserId?: string;
  loading: boolean;
  onChangeRole: (userId: string, role: Role) => Promise<void>;
  onChangeStatus: (userId: string, active: boolean) => Promise<void>;
};

export function UserManagementPage({
  users,
  currentUserId,
  loading,
  onChangeRole,
  onChangeStatus,
}: UserManagementPageProps) {
  const [busyUserId, setBusyUserId] = useState("");
  const [actionError, setActionError] = useState("");

  const runAction = async (userId: string, action: () => Promise<void>) => {
    setBusyUserId(userId);
    setActionError("");
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "User management action failed");
    } finally {
      setBusyUserId("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Super Admin</p>
        <h2 className="text-2xl font-semibold tracking-normal">User Management</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Control account access and role authority across the SafeX Portal.
        </p>
      </div>

      {actionError ? (
        <div className="rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {actionError}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Registered users</CardTitle>
          <CardDescription>Only Super Admins can change account roles or status.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="text-left text-xs uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="border-b pb-3">User</th>
                  <th className="border-b pb-3">Role</th>
                  <th className="border-b pb-3">Status</th>
                  <th className="border-b pb-3">Created</th>
                  <th className="border-b pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  const busy = busyUserId === user.id || loading;
                  const cannotRemoveAuthority = user.role === "Student" || (isSelf && user.role === "SuperAdmin");
                  return (
                    <tr key={user.id}>
                      <td className="border-b py-3">
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </td>
                      <td className="border-b py-3">
                        <Select
                          value={user.role}
                          disabled={busy || (isSelf && user.role === "SuperAdmin")}
                          onChange={(event) =>
                            runAction(user.id, () => onChangeRole(user.id, event.target.value as Role))
                          }
                        >
                          {roles.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="border-b py-3">
                        <Badge tone={user.active ? "green" : "red"}>{user.active ? "Active" : "Disabled"}</Badge>
                      </td>
                      <td className="border-b py-3 text-muted-foreground">{user.createdAt ?? "N/A"}</td>
                      <td className="border-b py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy || cannotRemoveAuthority}
                            onClick={() => runAction(user.id, () => onChangeRole(user.id, "Student"))}
                          >
                            <ShieldOff className="h-4 w-4" />
                            Remove authority
                          </Button>
                          <Button
                            variant={user.active ? "ghost" : "secondary"}
                            size="sm"
                            disabled={busy || isSelf}
                            onClick={() => runAction(user.id, () => onChangeStatus(user.id, !user.active))}
                          >
                            <ShieldCheck className="h-4 w-4" />
                            {user.active ? "Disable" : "Enable"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!users.length ? (
            <div className="mt-4 rounded-md border bg-background p-6 text-sm text-muted-foreground">
              No registered users were found.
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
