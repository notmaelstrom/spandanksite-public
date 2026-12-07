// The gallery's filters (components/GalleryFilters.tsx). Subjects are tagged by hand per photo in
// gallery.json (`subjects`); the camera comes from each photo's EXIF make and model (kept by the
// photo script for this) and the year from its `date`.

export const SUBJECTS = [
  { id: 'people', label: 'People' },
  { id: 'nature', label: 'Nature' },
  { id: 'sky', label: 'Sky' },
  { id: 'night', label: 'Night' },
  { id: 'city', label: 'City' },
  { id: 'animals', label: 'Animals' },
  { id: 'flowers', label: 'Flowers' },
] as const;

export type SubjectId = (typeof SUBJECTS)[number]['id'];

// Grouped by body rather than listing every model: the two Canons took most photos, and the
// phones and old point-and-shoots are a handful each.
export const CAMERAS = [
  { id: 'r6', label: 'Canon R6 Mark II' },
  { id: 't3i', label: 'Canon Rebel T3i' },
  { id: 'iphone', label: 'iPhone' },
  { id: 'other', label: 'Other cameras' },
] as const;

export type CameraId = (typeof CAMERAS)[number]['id'];

// From EXIF Make and Model, e.g. "Canon" + "Canon EOS R6m2". Photos without EXIF get no camera and
// only show while no camera is chosen.
export function cameraOf(make: string, model: string): CameraId {
  const name = `${make} ${model}`.toLowerCase();
  if (name.includes('r6m2') || name.includes('r6 mark ii')) return 'r6';
  if (name.includes('t3i')) return 't3i';
  if (name.includes('iphone')) return 'iphone';
  return 'other';
}

export const isSubject = (value: string | null): value is SubjectId => SUBJECTS.some(s => s.id === value);
export const isCamera = (value: string | null): value is CameraId => CAMERAS.some(c => c.id === value);
