"use client";
import {
Avatar,
Badge,
Button,
Card,DataTable,Icon,Toggle,type Column
} from "@/components/ui";
import {
preset
} from "@/features/settings/config";
import {
uid,
type Member
} from "@/lib/model";
import { useStore } from "@/lib/store";
import { memberPhoto } from "@/lib/avatars";
import type { Dispatch,SetStateAction } from "react";
export function TeamSettings({setMember,setError}: {setMember: Dispatch<SetStateAction<Member | null>>; setError: Dispatch<SetStateAction<string>>}) {
const {tenant,state,updateTenant,has,transact,log,toast,runAI,busy} = useStore();
const columns: Column<Member>[] = [
{ id: "member", className: "col-member", header: <>Team member</>, cell: (m) => <><div className="creator-table-name">
                        <Avatar name={m.name} photo={memberPhoto(m.id)} size={38} />
                        <span>
                          <strong>
                            {m.name}
                            {state.memberId === m.id && (
                              <small className="inline-you">You</small>
                            )}
                          </strong>
                          <small>{m.email}</small>
                        </span>
                      </div></> },
{ id: "role", className: "col-role", header: <>Role</>, cell: (m) => <>{m.role}</> },
{ id: "access", className: "col-access", header: <>Access</>, cell: (m) => <><div className="permission-badges">
                        {m.permissions.length === 6 ? (
                          <Badge>Full workspace access</Badge>
                        ) : m.permissions.length ? (
                          m.permissions.map((p) => <Badge key={p}>{p}</Badge>)
                        ) : (
                          <Badge>View only</Badge>
                        )}
                      </div></> },
{ id: "status", className: "col-status", header: <>Status</>, cell: (m) => <><Badge tone={m.active ? "green" : "neutral"} dot>
                        {m.active ? "Active" : "Deactivated"}
                      </Badge></> },
{ id: "actions", className: "col-actions", header: <><span className="sr-only">Actions</span></>, cell: (m) => <>{m.id !== "owner" && (
                        <div className="inline-group">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={!has("team")}
                            aria-label={`Edit ${m.name}`}
                            onClick={() => {
                              setMember(structuredClone(m));
                              setError("");
                            }}
                          >
                            Edit
                          </Button>
                          <Toggle
                            checked={m.active}
                            label={`${m.name} active`}
                            disabled={!has("team") || m.id === state.memberId}
                            onChange={() => {
                              updateTenant(
                                {
                                  members: tenant.members.map((v) =>
                                    v.id === m.id
                                      ? { ...v, active: !v.active }
                                      : v,
                                  ),
                                },
                                "team",
                              );
                              log(
                                "Access control",
                                m.active
                                  ? "Member deactivated"
                                  : "Member activated",
                                m.name,
                              );
                            }}
                          />
                        </div>
                      )}</> }
];
return ((
        <>
          <div className="team-banner">
            <div>
              <h3>The right people. The right access.</h3>
              <p>
                Give each teammate the permissions they need to do their best
                work.
              </p>
            </div>
            <Button
              icon="Plus"
              disabled={!has("team")}
              onClick={() => {
                setMember({
                  id: uid(),
                  name: "",
                  email: "",
                  role: "Campaign manager",
                  permissions: [...preset["Campaign manager"]],
                  active: true,
                });
                setError("");
              }}
            >
              Add team member
            </Button>
          </div>
          <Card className="table-wrap overflow-x-auto">
            <DataTable className="team-table" rows={tenant.members} columns={columns} rowKey={member => member.id} caption="Workspace team members" />
          </Card>
          <div className="demo-note">
            <Icon name="Eye" size={18} />
            <p>
              Preview employee access using the profile menu at the bottom of
              the sidebar. A viewer can explore; a reviewer can approve content;
              finance can record payments. These are presentation controls, not
              production authentication.
            </p>
          </div>
        </>
      ));
}
