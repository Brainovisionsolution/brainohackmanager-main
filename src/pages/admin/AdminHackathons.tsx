import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useHackathons, useCreateHackathon, useUpdateHackathon } from "@/hooks/useData";
import { fetchApi } from "@/integrations/api";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminHackathons() {
  const { data: hackathons, isLoading } = useHackathons();
  const createHackathon = useCreateHackathon();
  const updateHackathon = useUpdateHackathon();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [winnerCount, setWinnerCount] = useState(3);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [instructions, setInstructions] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const INITIAL_DEFAULT_PHASES = [
    { id: "inauguration", name: "Inauguration & Briefing", durationMinutes: 60, maxMarks: 0, enabled: true },
    { id: "ideation", name: "Ideation & Problem Framing", durationMinutes: 60, maxMarks: 20, enabled: true },
    { id: "prototype", name: "Prototype & Code Development", durationMinutes: 240, maxMarks: 50, enabled: true },
    { id: "presentation", name: "Final Project Presentation", durationMinutes: 120, maxMarks: 30, enabled: true },
    { id: "valedictory", name: "Valedictory & Prize Distribution", durationMinutes: 60, maxMarks: 0, enabled: true },
  ];

  const [defaultPhases, setDefaultPhases] = useState(INITIAL_DEFAULT_PHASES);
  const [autoAllocatePhases, setAutoAllocatePhases] = useState(true);

  // Recalculate end date and phase times when start date or durations change
  const calculateTimings = (startStr: string, phasesList: typeof INITIAL_DEFAULT_PHASES) => {
    if (!startStr) return { calculatedPhases: [], calculatedEnd: "" };
    let startTime = new Date(startStr).getTime();
    if (isNaN(startTime)) return { calculatedPhases: [], calculatedEnd: "" };

    const calculatedPhases = [];
    for (const p of phasesList) {
      if (!p.enabled) continue;
      const pStart = new Date(startTime);
      const pEnd = new Date(startTime + p.durationMinutes * 60 * 1000);
      startTime = pEnd.getTime();
      calculatedPhases.push({
        id: p.id,
        name: p.name,
        description: `${p.durationMinutes} min round`,
        max_marks: p.maxMarks,
        start_date: pStart.toISOString(),
        end_date: pEnd.toISOString(),
        timer_enabled: true,
        durationMinutes: p.durationMinutes
      });
    }

    const calculatedEnd = startTime ? new Date(startTime).toISOString().slice(0, 16) : "";
    return { calculatedPhases, calculatedEnd };
  };

  const handleStartDateChange = (newStart: string) => {
    setStartDate(newStart);
    if (autoAllocatePhases && newStart) {
      const { calculatedEnd } = calculateTimings(newStart, defaultPhases);
      if (calculatedEnd) setEndDate(calculatedEnd);
    }
  };

  const togglePhaseEnabled = (idx: number) => {
    const updated = [...defaultPhases];
    updated[idx].enabled = !updated[idx].enabled;
    setDefaultPhases(updated);
    if (autoAllocatePhases && startDate) {
      const { calculatedEnd } = calculateTimings(startDate, updated);
      if (calculatedEnd) setEndDate(calculatedEnd);
    }
  };

  const updatePhaseDuration = (idx: number, mins: number) => {
    const updated = [...defaultPhases];
    updated[idx].durationMinutes = Math.max(15, mins);
    setDefaultPhases(updated);
    if (autoAllocatePhases && startDate) {
      const { calculatedEnd } = calculateTimings(startDate, updated);
      if (calculatedEnd) setEndDate(calculatedEnd);
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) return toast.error("Name is required");
    try {
      const { calculatedPhases } = calculateTimings(startDate, defaultPhases);
      await createHackathon.mutateAsync({
        name,
        description: description || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        winner_count: winnerCount,
        max_team_size: maxTeamSize,
        instructions: instructions || undefined,
        registration_deadline: registrationDeadline || undefined,
        phases: autoAllocatePhases ? calculatedPhases : [],
      } as any);
      toast.success("Hackathon created with default phases! 🚀");
      setOpen(false);
      resetForm();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleEdit = (hack: any) => {
    setEditId(hack.id);
    setName(hack.name);
    setDescription(hack.description || "");
    setInstructions(hack.instructions || "");
    setStartDate(hack.start_date ? hack.start_date.slice(0, 16) : "");
    setEndDate(hack.end_date ? hack.end_date.slice(0, 16) : "");
    setRegistrationDeadline(hack.registration_deadline ? hack.registration_deadline.slice(0, 16) : "");
    setWinnerCount(hack.winner_count);
    setMaxTeamSize(hack.max_team_size ?? 4);
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!name.trim()) return toast.error("Name is required");
    try {
      await updateHackathon.mutateAsync({
        id: editId,
        name,
        description: description || null,
        instructions: instructions || null,
        start_date: startDate || null,
        end_date: endDate || null,
        registration_deadline: registrationDeadline || null,
        winner_count: winnerCount,
        max_team_size: maxTeamSize,
      });
      toast.success("Hackathon updated!");
      setEditOpen(false);
      resetForm();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetchApi(`/hackathons/${deleteId}`, { method: "DELETE" });
      toast.success("Hackathon deleted");
      qc.invalidateQueries({ queryKey: ["hackathons"] });
      qc.invalidateQueries({ queryKey: ["phases"] });
      qc.invalidateQueries({ queryKey: ["domains"] });
      qc.invalidateQueries({ queryKey: ["teams"] });
      qc.invalidateQueries({ queryKey: ["admin-teams"] });
      qc.invalidateQueries({ queryKey: ["team-jury-assignments"] });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleteId(null);
    }
  };

  const handleToggleActive = async (id: string, currentlyActive: boolean) => {
    try {
      await updateHackathon.mutateAsync({ id, is_active: !currentlyActive });
      toast.success(currentlyActive ? "Hackathon deactivated" : "Hackathon activated");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const resetForm = () => {
    setName("");
    setDescription("");
    setStartDate("");
    setEndDate("");
    setWinnerCount(3);
    setMaxTeamSize(4);
    setInstructions("");
    setRegistrationDeadline("");
    setEditId("");
    setDefaultPhases(INITIAL_DEFAULT_PHASES);
  };

  const renderCreateForm = () => {
    const { calculatedPhases } = calculateTimings(startDate, defaultPhases);
    return (
      <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        <div className="space-y-2">
          <Label>Hackathon Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="HackFest 2026" className="bg-background/50 border-border/50" />
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your hackathon..." className="bg-background/50 border-border/50" />
        </div>
        <div className="space-y-2">
          <Label>Instructions</Label>
          <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Instructions for participants..." className="bg-background/50 border-border/50" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Hackathon Start Time</Label>
            <Input type="datetime-local" value={startDate} onChange={(e) => handleStartDateChange(e.target.value)} className="bg-background/50 border-border/50" />
          </div>
          <div className="space-y-2">
            <Label>Hackathon End Time (Auto-calculated)</Label>
            <Input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-background/50 border-border/50" />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Registration Deadline</Label>
          <Input type="datetime-local" value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)} className="bg-background/50 border-border/50" />
        </div>

        {/* Default Phases Auto-Allocation Section */}
        <div className="p-4 rounded-xl bg-background/30 border border-primary/20 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-primary">Default Phases & Auto Timing Allocation</h4>
              <p className="text-xs text-muted-foreground">Select default phases to auto-generate and schedule sequentially from Start Time.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">Auto-Allocate</span>
              <input
                type="checkbox"
                checked={autoAllocatePhases}
                onChange={(e) => setAutoAllocatePhases(e.target.checked)}
                className="h-4 w-4 rounded accent-primary cursor-pointer"
              />
            </div>
          </div>

          {autoAllocatePhases && (
            <div className="space-y-2 pt-2 border-t border-border/20">
              {defaultPhases.map((p, idx) => {
                const calc = calculatedPhases.find((cp) => cp.id === p.id);
                return (
                  <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg bg-background/50 border border-border/30 text-xs">
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        onChange={() => togglePhaseEnabled(idx)}
                        className="h-3.5 w-3.5 accent-primary cursor-pointer"
                      />
                      <span className={`font-medium ${p.enabled ? "" : "line-through text-muted-foreground"}`}>{p.name}</span>
                    </div>
                    {p.enabled && (
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground">Duration:</span>
                          <Input
                            type="number"
                            value={p.durationMinutes}
                            onChange={(e) => updatePhaseDuration(idx, Number(e.target.value))}
                            className="w-16 h-6 text-xs p-1 text-center bg-background/80"
                            min={15}
                            step={15}
                          />
                          <span className="text-muted-foreground">min</span>
                        </div>
                        {calc && startDate && (
                          <div className="text-[11px] text-primary font-mono bg-primary/10 px-2 py-0.5 rounded">
                            {new Date(calc.start_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(calc.end_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Winner Count</Label>
            <Input type="number" value={winnerCount} onChange={(e) => setWinnerCount(Number(e.target.value))} min={1} max={20} className="bg-background/50 border-border/50" />
          </div>
          <div className="space-y-2">
            <Label>Max Team Size</Label>
            <Input type="number" value={maxTeamSize} onChange={(e) => setMaxTeamSize(Number(e.target.value))} min={1} max={20} className="bg-background/50 border-border/50" />
          </div>
        </div>
        <Button onClick={handleCreate} disabled={createHackathon.isPending} className="w-full bg-gradient-to-r from-primary to-neon-blue hover:opacity-90 text-primary-foreground rounded-xl">
          {createHackathon.isPending ? "Creating..." : "Create Hackathon"}
        </Button>
      </div>
    );
  };

  const renderEditForm = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="HackFest 2026" className="bg-background/50 border-border/50" />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your hackathon..." className="bg-background/50 border-border/50" />
      </div>
      <div className="space-y-2">
        <Label>Instructions</Label>
        <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Instructions for participants..." className="bg-background/50 border-border/50" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Start Date</Label>
          <Input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-background/50 border-border/50" />
        </div>
        <div className="space-y-2">
          <Label>End Date</Label>
          <Input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-background/50 border-border/50" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Registration Deadline</Label>
        <Input type="datetime-local" value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)} className="bg-background/50 border-border/50" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Winner Count</Label>
          <Input type="number" value={winnerCount} onChange={(e) => setWinnerCount(Number(e.target.value))} min={1} max={20} className="bg-background/50 border-border/50" />
        </div>
        <div className="space-y-2">
          <Label>Max Team Size</Label>
          <Input type="number" value={maxTeamSize} onChange={(e) => setMaxTeamSize(Number(e.target.value))} min={1} max={20} className="bg-background/50 border-border/50" />
        </div>
      </div>
      <Button onClick={handleUpdate} disabled={updateHackathon.isPending} className="w-full bg-gradient-to-r from-primary to-neon-blue hover:opacity-90 text-primary-foreground rounded-xl">
        {updateHackathon.isPending ? "Saving..." : "Save Changes"}
      </Button>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Hackathons</h1>
            <p className="text-muted-foreground text-sm">Create and manage hackathon events.</p>
          </div>
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-primary to-neon-blue hover:opacity-90 text-primary-foreground rounded-xl gap-2">
                <Plus className="h-4 w-4" /> New Hackathon
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-card max-w-xl">
              <DialogHeader>
                <DialogTitle>Create Hackathon</DialogTitle>
              </DialogHeader>
              {renderCreateForm()}
            </DialogContent>
          </Dialog>
        </motion.div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !hackathons || hackathons.length === 0 ? (
          <Card className="glass-card p-8 text-center">
            <p className="text-muted-foreground">No hackathons yet. Create your first one!</p>
          </Card>
        ) : (
          <div className="grid gap-4">
            {hackathons.map((hack, i) => (
              <motion.div key={hack.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="glass-card-hover">
                  <CardContent className="flex items-center justify-between p-6">
                    <div>
                      <h3 className="text-lg font-semibold">{hack.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {hack.start_date ? new Date(hack.start_date).toLocaleDateString() : "No start date"}
                        {hack.end_date ? ` – ${new Date(hack.end_date).toLocaleDateString()}` : ""}
                        {" • "}Top {hack.winner_count} winners
                        {" • "}Max {hack.max_team_size} members/team
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`cursor-pointer ${hack.is_active ? "status-completed" : "status-pending"}`}
                        onClick={() => handleToggleActive(hack.id, hack.is_active)}
                      >
                        {hack.is_active ? "Active" : "Inactive"}
                      </Badge>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(hack)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => setDeleteId(hack.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="glass-card">
          <DialogHeader>
            <DialogTitle>Edit Hackathon</DialogTitle>
          </DialogHeader>
          {renderEditForm()}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="glass-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Hackathon</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this hackathon? This action cannot be undone and will remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
