import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Trash2, Users, ChevronDown, ChevronUp, FileSpreadsheet } from "lucide-react";
import { useAdminTeams, useAdminDeleteTeam, useRemoveTeamMember } from "@/hooks/useData";
import { toast } from "sonner";
import React, { useState } from "react";
import * as XLSX from "xlsx";
import { downloadMasterExcel } from "@/lib/exportMasterExcel";

export default function AdminTeams() {
  const { data: teams, isLoading } = useAdminTeams();
  const deleteTeam = useAdminDeleteTeam();
  const removeMember = useRemoveTeamMember();
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

  const handleExportCSV = () => {
    if (!teams || teams.length === 0) {
      toast.error("No data to export");
      return;
    }

    const flatData = teams.flatMap((team: any) => 
      team.members.map((member: any) => ({
        "Hackathon Name": team.hackathons?.name || "Unknown",
        "Domain Name": team.domains?.name || "None",
        "Team Name": team.name,
        "Team ID": team.id,
        "Participant Name": member.profiles?.full_name || "Unknown",
        "Role": member.is_leader ? "Leader" : "Member",
        "Email": member.email || "N/A",
        "Phone": member.country_code && member.phone ? `${member.country_code} ${member.phone}` : member.phone || "N/A",
        "College Name": member.college_name || "N/A",
        "Department": member.department || "N/A"
      }))
    );

    const worksheet = XLSX.utils.json_to_sheet(flatData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Teams & Participants");
    XLSX.writeFile(workbook, "hackathon_teams_export.xlsx");
    toast.success("Teams exported successfully!");
  };

  const handleDeleteTeam = async (id: string) => {
    if (confirm("Are you sure you want to delete this entire team and all its members?")) {
      try {
        await deleteTeam.mutateAsync(id);
        toast.success("Team deleted successfully.");
      } catch (err: any) {
        toast.error(err.message);
      }
    }
  };

  const handleRemoveMember = async (id: string) => {
    if (confirm("Remove this member from the team?")) {
      try {
        await removeMember.mutateAsync(id);
        toast.success("Member removed.");
      } catch (err: any) {
        toast.error(err.message);
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold">Teams & Participants</h1>
            <p className="text-muted-foreground text-sm">Manage all teams across all hackathons.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                try {
                  const res = await downloadMasterExcel();
                  toast.success(`Master Excel downloaded (${res.participantsCount} participants, ${res.teamsCount} teams)!`);
                } catch (err: any) {
                  toast.error(err.message || "Export failed");
                }
              }}
              className="gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              <FileSpreadsheet className="h-4 w-4" /> Download Master Data (.xlsx)
            </Button>
            <Button onClick={handleExportCSV} variant="outline" className="gap-2 rounded-xl">
              <Download className="h-4 w-4" /> Export Basic Teams
            </Button>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                All Teams ({teams?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : !teams || teams.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No teams found.</p>
              ) : (
                <div className="rounded-xl overflow-hidden border border-border/50">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Hackathon</TableHead>
                        <TableHead>Team Name</TableHead>
                        <TableHead>Domain</TableHead>
                        <TableHead>Members</TableHead>
                        <TableHead className="w-[100px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {teams.map((team: any) => {
                        const isExpanded = expandedTeamId === team.id;
                        return (
                          <React.Fragment key={team.id}>
                            <TableRow className="hover:bg-muted/30 cursor-pointer" onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}>
                              <TableCell className="font-medium">{team.hackathons?.name || "Unknown"}</TableCell>
                              <TableCell>{team.name}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{team.domains?.name || "Unassigned"}</Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  {team.members?.length || 0}
                                  {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                  onClick={(e) => { e.stopPropagation(); handleDeleteTeam(team.id); }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                            <AnimatePresence>
                              {isExpanded && (
                                <TableRow>
                                  <TableCell colSpan={5} className="p-0 border-b-0">
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: "auto", opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      className="overflow-hidden bg-muted/20"
                                    >
                                      <div className="p-4 space-y-3">
                                        <h4 className="text-sm font-semibold text-primary">Team Members ({team.members?.length})</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                          {team.members?.map((member: any) => (
                                            <div key={member.id} className="p-3 rounded-lg bg-background border border-border/50 flex justify-between items-start">
                                              <div>
                                                <p className="font-medium text-sm flex items-center gap-2">
                                                  {member.profiles?.full_name}
                                                  {member.is_leader && <Badge className="text-[10px] h-4 px-1">Leader</Badge>}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">Email: {member.email || "N/A"}</p>
                                                <p className="text-xs text-muted-foreground">Phone: {member.country_code} {member.phone || "N/A"}</p>
                                                <p className="text-xs text-muted-foreground">College: {member.college_name || "N/A"}</p>
                                                <p className="text-xs text-muted-foreground">Dept: {member.department || "N/A"}</p>
                                              </div>
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 px-2 text-xs text-destructive hover:bg-destructive/10"
                                                onClick={() => handleRemoveMember(member.id)}
                                              >
                                                Remove
                                              </Button>
                                            </div>
                                          ))}
                                          {(!team.members || team.members.length === 0) && (
                                            <p className="text-xs text-muted-foreground italic">No members found.</p>
                                          )}
                                        </div>
                                      </div>
                                    </motion.div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </AnimatePresence>
                          </React.Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
