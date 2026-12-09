import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Zap, FolderKanban, Trophy, CheckCircle2, FileSpreadsheet } from "lucide-react";
import { motion } from "framer-motion";
import { useHackathons, useDomains, useTeams, useAllUsersWithRoles, useApproveRole } from "@/hooks/useData";
import { CountdownTimer } from "@/components/CountdownTimer";
import { downloadMasterExcel } from "@/lib/exportMasterExcel";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

export default function AdminDashboard() {
  const { data: hackathons } = useHackathons();
  const { data: domains } = useDomains();
  const { data: teams } = useTeams();
  const { data: users } = useAllUsersWithRoles();
  const approveRole = useApproveRole();

  const pendingApprovals = (users || []).filter((u) => !u.approved && u.role === "jury");
  const activeHackathon = hackathons?.find((h) => h.is_active);

  const handleApprove = async (roleId: string, name?: string) => {
    try {
      await approveRole.mutateAsync(roleId);
      toast.success(`Jury ${name ? `"${name}" ` : ""}approved successfully! 🚀`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <motion.div {...fadeIn} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground text-sm">Manage your hackathon platform.</p>
          </div>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                const res = await downloadMasterExcel();
                toast.success(`Master Data exported (${res.participantsCount} participants, ${res.teamsCount} teams)!`);
              } catch (err: any) {
                toast.error(err.message || "Export failed");
              }
            }}
            className="rounded-xl gap-2"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Download Master Data (.xlsx)
          </Button>
        </motion.div>

        {/* Active hackathon timer */}
        {activeHackathon?.end_date && activeHackathon.timer_enabled && (
          <motion.div {...fadeIn} transition={{ delay: 0.05 }}>
            <Card className="glass-card border-primary/20">
              <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold gradient-text">{activeHackathon.name}</h3>
                  <p className="text-xs text-muted-foreground">Active Hackathon</p>
                </div>
                <CountdownTimer targetDate={activeHackathon.end_date} />
              </CardContent>
            </Card>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: "Hackathons", value: String(hackathons?.length || 0), icon: Zap, subtitle: `${(hackathons || []).filter((h) => h.is_active).length} active` },
            { title: "Total Teams", value: String(teams?.length || 0), icon: Users, subtitle: "Registered teams" },
            { title: "Domains", value: String(domains?.length || 0), icon: FolderKanban, subtitle: "Active domains" },
            { title: "Pending Approvals", value: String(pendingApprovals.length), icon: Trophy, subtitle: "Jury requests" },
          ].map((item, i) => (
            <motion.div key={item.title} {...fadeIn} transition={{ delay: 0.1 + i * 0.1 }}>
              <Card className="glass-card-hover">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{item.title}</CardTitle>
                  <item.icon className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{item.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">{item.subtitle}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {pendingApprovals.length > 0 && (
          <motion.div {...fadeIn} transition={{ delay: 0.4 }}>
            <Card className="glass-card border-amber-500/30">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Pending Jury Approvals</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">Approve jury members so they can evaluate assigned teams.</p>
                </div>
                <Link to="/admin/users" className="text-xs text-primary hover:underline">
                  Manage all users →
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pendingApprovals.map((u: any) => (
                    <div key={u.id} className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/40">
                      <div>
                        <p className="text-sm font-semibold">{u.full_name || u.profiles?.full_name || u.email || "Unknown"}</p>
                        <p className="text-xs text-muted-foreground">{u.email ? `${u.email} • ` : ""}Jury approval requested</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full font-medium">Pending</span>
                        <Button
                          size="sm"
                          onClick={() => handleApprove(u.id, u.full_name)}
                          className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg gap-1 font-medium"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
