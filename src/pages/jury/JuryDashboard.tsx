import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ClipboardCheck, Clock, Users, ChevronRight, CheckCircle, Circle, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useMyAssignedTeams } from "@/hooks/useData";
import { Link } from "react-router-dom";

const fadeIn = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } };

export default function JuryDashboard() {
  const { data: teams, isLoading } = useMyAssignedTeams();

  const totalTeams = (teams || []).length;
  const totalPending = (teams || []).reduce(
    (sum: number, t: any) => sum + (t.phases || []).filter((p: any) => p.submission && !p.evaluation).length, 0
  );
  const totalDone = (teams || []).reduce(
    (sum: number, t: any) => sum + (t.phases || []).filter((p: any) => p.evaluation).length, 0
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <motion.div {...fadeIn}>
          <h1 className="text-2xl font-bold">Jury Dashboard</h1>
          <p className="text-muted-foreground text-sm">Manage evaluations for your assigned teams.</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: "Assigned Teams", value: String(totalTeams), icon: Users, subtitle: "Teams to evaluate", color: "text-primary" },
            { title: "Pending Evaluations", value: String(totalPending), icon: ClipboardCheck, subtitle: "Submissions awaiting review", color: "text-warning" },
            { title: "Completed", value: String(totalDone), icon: Clock, subtitle: "Evaluations submitted", color: "text-green-400" },
          ].map((item, i) => (
            <motion.div key={item.title} {...fadeIn} transition={{ delay: i * 0.1 }}>
              <Card className="glass-card-hover">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{item.title}</CardTitle>
                  <item.icon className={`h-4 w-4 ${item.color}`} />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${item.color}`}>{item.value}</div>
                  <p className="text-xs text-muted-foreground mt-1">{item.subtitle}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Assigned teams overview */}
        <motion.div {...fadeIn} transition={{ delay: 0.3 }}>
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">My Assigned Teams</CardTitle>
              <Link to="/jury/evaluations">
                <Button variant="outline" size="sm" className="rounded-xl gap-1.5 border-border/50">
                  Open Evaluation Panel <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : !teams || teams.length === 0 ? (
                <p className="text-sm text-muted-foreground">No teams assigned yet. Contact your admin.</p>
              ) : (
                <div className="space-y-3">
                  {(teams as any[]).map((team: any) => {
                    const phasesDone = (team.phases || []).filter((p: any) => p.evaluation).length;
                    const phasesPending = (team.phases || []).filter((p: any) => p.submission && !p.evaluation).length;
                    const phasesTotal = (team.phases || []).length;
                    return (
                      <Link to={`/jury/evaluations`} key={team.team_id}>
                        <div className="flex items-center justify-between p-3 rounded-xl bg-background/30 border border-border/30 hover:border-primary/30 transition-colors cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                              <span className="text-xs font-bold text-primary">{team.team_name.charAt(0)}</span>
                            </div>
                            <div>
                              <p className="font-medium text-sm">{team.team_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {team.domain_name || "No domain"} · {phasesTotal} phase(s)
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {phasesPending > 0 ? (
                              <Badge variant="outline" className="status-pending text-xs gap-1">
                                <AlertCircle className="h-2.5 w-2.5" /> {phasesPending} pending
                              </Badge>
                            ) : phasesDone > 0 ? (
                              <Badge variant="outline" className="status-completed text-xs gap-1">
                                <CheckCircle className="h-2.5 w-2.5" /> {phasesDone}/{phasesTotal} done
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs text-muted-foreground gap-1">
                                <Circle className="h-2.5 w-2.5" /> No submissions
                              </Badge>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
