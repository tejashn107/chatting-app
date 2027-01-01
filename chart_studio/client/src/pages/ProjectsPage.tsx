import React, { useState } from 'react';
import {
  Copy,
  Edit3,
  Folder,
  FolderPlus,
  History,
  Star,
  Trash2,
} from 'lucide-react';
import type { ChartModel, ProjectModel } from '../types';

interface ProjectsPageProps {
  projects: ProjectModel[];
  charts: ChartModel[];
  onCreateProject: (data: {
    name: string;
    description: string;
    folder: string;
  }) => Promise<void>;
  onUpdateProject: (
    id: string,
    patch: Partial<ProjectModel> & { historyNote?: string },
  ) => Promise<void>;
  onDuplicateProject: (id: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onOpenChart: (chart: ChartModel) => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  projects,
  charts,
  onCreateProject,
  onUpdateProject,
  onDuplicateProject,
  onDeleteProject,
  onOpenChart,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newFolder, setNewFolder] = useState('General');
  const [editingProject, setEditingProject] = useState<ProjectModel | null>(null);
  const [historyProject, setHistoryProject] = useState<ProjectModel | null>(null);

  const folders = ['All', ...Array.from(new Set(projects.map((p) => p.folder)))];
  const visible =
    selectedFolder === 'All'
      ? projects
      : projects.filter((p) => p.folder === selectedFolder);

  return (
    <div className="space-y-6">
      {/* Create New Project */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <FolderPlus className="h-5 w-5 text-indigo-500" />
          Create New Project
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Project Name..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 md:col-span-2"
          />
          <div className="flex gap-2">
            <input
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="Folder"
              className="w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              onClick={async () => {
                if (!newName.trim()) return;
                await onCreateProject({
                  name: newName.trim(),
                  description: newDesc.trim(),
                  folder: newFolder.trim() || 'General',
                });
                setNewName('');
                setNewDesc('');
              }}
              className="w-1/2 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500"
            >
              Create
            </button>
          </div>
        </div>
      </div>

      {/* Folder Tabs */}
      <div className="flex flex-wrap gap-2">
        {folders.map((folder) => (
          <button
            key={folder}
            onClick={() => setSelectedFolder(folder)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedFolder === folder
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Folder className="h-3.5 w-3.5" />
            {folder}
          </button>
        ))}
      </div>

      {/* Project Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((proj) => {
          const attachedCharts = charts.filter((c) => c.projectId === proj.id);
          return (
            <div
              key={proj.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-500">
                      {proj.folder}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Updated {new Date(proj.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold">{proj.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {proj.description || 'No description provided.'}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      void onUpdateProject(proj.id, {
                        isFavorite: !proj.isFavorite,
                        historyNote: proj.isFavorite
                          ? 'Removed from favorites'
                          : 'Marked as favorite',
                      })
                    }
                    className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        proj.isFavorite
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-400'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => setEditingProject(proj)}
                    title="Rename / Edit"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-500 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => void onDuplicateProject(proj.id)}
                    title="Duplicate"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-cyan-500 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setHistoryProject(proj)}
                    title="History"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <History className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => void onDeleteProject(proj.id)}
                    title="Move to trash"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Attached Charts ({attachedCharts.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {attachedCharts.length === 0 ? (
                    <span className="text-xs text-slate-500">
                      No charts linked yet.
                    </span>
                  ) : (
                    attachedCharts.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => onOpenChart(c)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:border-indigo-500 hover:text-indigo-500 dark:border-slate-700"
                      >
                        {c.title}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold">Edit Project Details</h3>
            <div className="mt-3 space-y-3 text-xs">
              <input
                value={editingProject.name}
                onChange={(e) =>
                  setEditingProject({ ...editingProject, name: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                value={editingProject.folder}
                onChange={(e) =>
                  setEditingProject({ ...editingProject, folder: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <textarea
                rows={3}
                value={editingProject.description}
                onChange={(e) =>
                  setEditingProject({
                    ...editingProject,
                    description: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setEditingProject(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await onUpdateProject(editingProject.id, {
                    name: editingProject.name,
                    folder: editingProject.folder,
                    description: editingProject.description,
                    historyNote: 'Edited project metadata',
                  });
                  setEditingProject(null);
                }}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold">
              {historyProject.name} — History
            </h3>
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
              {historyProject.history.map((h, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
                >
                  <p className="font-semibold">{h.note}</p>
                  <p className="text-slate-400">
                    {new Date(h.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 text-right">
              <button
                onClick={() => setHistoryProject(null)}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
