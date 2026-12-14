import React, { useState } from 'react';
import { BookOpen, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { StudyLecture } from '../types';
import { extractYouTubeVideoId, isYouTubeShortsUrl } from '../store/useSteadyStore';

interface LecturesViewProps {
  lectures: StudyLecture[];
  blockYouTubeShorts: boolean;
  onAddLecture: (title: string, subject: string, url: string, videoId: string) => string;
  onUpdateNotes: (id: string, notes: string) => void;
  onDeleteLecture: (id: string) => void;
}

export const LecturesView: React.FC<LecturesViewProps> = ({
  lectures,
  blockYouTubeShorts,
  onAddLecture,
  onUpdateNotes,
  onDeleteLecture,
}) => {
  const [selectedId, setSelectedId] = useState<string>(lectures[0]?.id ?? '');
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const activeLecture = lectures.find((l) => l.id === selectedId) ?? lectures[0] ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (blockYouTubeShorts && isYouTubeShortsUrl(urlInput)) {
      setErrorMsg('YouTube Shorts are permanently blocked to protect your focus. Paste a full lecture video link instead.');
      return;
    }
    const videoId = extractYouTubeVideoId(urlInput);
    if (!videoId) {
      setErrorMsg('Paste a valid YouTube video URL or 11-character video ID.');
      return;
    }
    setErrorMsg('');
    const newId = onAddLecture(titleInput, subjectInput, urlInput, videoId);
    setSelectedId(newId);
    setUrlInput('');
    setTitleInput('');
    setSubjectInput('');
  };

  return (
    <div className="space-y-6">
      {/* Add Lecture Bar */}
      <form
        onSubmit={handleAdd}
        className="border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 rounded-xl"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="lecture-url"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              YouTube Lecture URL (Shorts, sidebar feeds, and comments are stripped automatically)
            </label>
            <input
              id="lecture-url"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="sm:w-56">
            <label
              htmlFor="lecture-title"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Lecture Title
            </label>
            <input
              id="lecture-title"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="e.g. Week 5 Thermodynamics"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="sm:w-40">
            <label
              htmlFor="lecture-subject"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Subject
            </label>
            <input
              id="lecture-subject"
              type="text"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              placeholder="Physics"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Load Lecture
          </button>
        </div>
        {errorMsg && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{errorMsg}</p>}
      </form>

      {/* Main Split: Player + Notes vs Saved Lecture List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {activeLecture ? (
            <div className="overflow-hidden border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 rounded-xl">
              <div className="aspect-video w-full bg-slate-950">
                <iframe
                  title={activeLecture.title}
                  src={`https://www.youtube-nocookie.com/embed/${activeLecture.videoId}?rel=0&modestbranding=1`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="p-6">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeLecture.subject} · Added {activeLecture.addedAt} · Feed-free study mode
                </p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-50">
                  {activeLecture.title}
                </h2>

                <div className="mt-5">
                  <label
                    htmlFor="lecture-notes"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Lecture Notes (auto-saved locally)
                  </label>
                  <textarea
                    id="lecture-notes"
                    rows={5}
                    value={activeLecture.notes}
                    onChange={(e) => onUpdateNotes(activeLecture.id, e.target.value)}
                    placeholder="Write timestamps, definitions, or exam formulas while you watch..."
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900 rounded-xl">
              <BookOpen className="h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                No lectures saved yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Paste a YouTube lecture link above to watch without recommended feeds, Shorts, or comments.
              </p>
            </div>
          )}
        </div>

        {/* Saved Lectures Playlist */}
        <aside className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4 rounded-xl">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Saved Study Lectures
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Watch academic videos without algorithm traps
          </p>

          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {lectures.map((lec) => {
              const isSelected = activeLecture?.id === lec.id;
              return (
                <div
                  key={lec.id}
                  className={`flex items-start justify-between gap-2 py-3 ${
                    isSelected ? 'bg-blue-50/60 -mx-2 px-2 rounded-lg dark:bg-blue-950/20' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(lec.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    <PlayCircle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-400'
                          : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {lec.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {lec.subject} · {lec.notes.trim() ? 'Has notes' : 'No notes'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteLecture(lec.id)}
                    aria-label={`Delete ${lec.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
