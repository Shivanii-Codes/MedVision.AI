import { useEffect, useState } from 'react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { StickyNote, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import type { PatientNote } from '@/types/types';

interface PatientNotesProps {
  analysisRecordId: string;
}

function formatTs(ts: string) {
  return new Date(ts).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function PatientNotes({ analysisRecordId }: PatientNotesProps) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<PatientNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchNotes();
  }, [analysisRecordId]);

  const fetchNotes = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('patient_notes')
        .select('*')
        .eq('analysis_record_id', analysisRecordId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setNotes(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('fetchNotes error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newText.trim()) { toast.error('Note cannot be empty'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('patient_notes').insert({
        user_id: user!.id,
        analysis_record_id: analysisRecordId,
        note_text: newText.trim(),
      });
      if (error) throw error;
      setNewText('');
      setAdding(false);
      toast.success('Note added');
      await fetchNotes();
    } catch (err: any) {
      toast.error('Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (id: string) => {
    if (!editText.trim()) { toast.error('Note cannot be empty'); return; }
    setSaving(true);
    try {
      const { error } = await supabase
        .from('patient_notes')
        .update({ note_text: editText.trim() })
        .eq('id', id);
      if (error) throw error;
      setEditingId(null);
      toast.success('Note updated');
      await fetchNotes();
    } catch (err: any) {
      toast.error('Failed to update note');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('patient_notes').delete().eq('id', id);
      if (error) throw error;
      setNotes((prev) => prev.filter((n) => n.id !== id));
      toast.success('Note deleted');
    } catch (err: any) {
      toast.error('Failed to delete note');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-medium">Patient Notes</h3>
          {notes.length > 0 && (
            <span className="text-xs text-muted-foreground">({notes.length})</span>
          )}
        </div>
        {!adding && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Note
          </Button>
        )}
      </div>

      {adding && (
        <div className="space-y-2">
          <Textarea
            placeholder="Write a note, observation, or doctor feedback…"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={3}
            className="text-sm resize-none"
            autoFocus
          />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm" onClick={() => { setAdding(false); setNewText(''); }}>
              <X className="h-3.5 w-3.5 mr-1" /> Cancel
            </Button>
            <Button size="sm" onClick={handleAdd} disabled={saving}>
              <Check className="h-3.5 w-3.5 mr-1" /> Save
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full bg-muted" />
          <Skeleton className="h-10 w-3/4 bg-muted" />
        </div>
      ) : notes.length === 0 && !adding ? (
        <p className="text-sm text-muted-foreground py-2">No notes yet. Add a note to track observations or doctor feedback.</p>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <div key={note.id} className="rounded-lg border border-border bg-secondary p-4 space-y-2">
              {editingId === note.id ? (
                <>
                  <Textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={3}
                    className="text-sm resize-none bg-background"
                    autoFocus
                  />
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" size="sm" onClick={() => setEditingId(null)}>
                      <X className="h-3.5 w-3.5 mr-1" /> Cancel
                    </Button>
                    <Button size="sm" onClick={() => handleEdit(note.id)} disabled={saving}>
                      <Check className="h-3.5 w-3.5 mr-1" /> Update
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-foreground whitespace-pre-wrap text-pretty">{note.note_text}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {note.updated_at !== note.created_at
                        ? `Edited ${formatTs(note.updated_at)}`
                        : formatTs(note.created_at)}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => { setEditingId(note.id); setEditText(note.note_text); }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(note.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
