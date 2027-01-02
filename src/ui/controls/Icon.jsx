// The icons, of Lucide. The bundle only has the ones of this list
import {
    BookOpen, Box, Check, ChevronRight, CircleAlert, ClipboardPaste, Code, Cookie, Copy, CopyPlus, Download, ExternalLink, Eye, EyeOff, FilePlus2, FolderOpen, Globe, Info, Link, Maximize2, Menu, Minimize2,
    MousePointer2, Network, Palette, Pause, Plus, Redo2, RefreshCw, Save, Scan, Search, Settings2, SlidersHorizontal, Sparkles, Spline, SquareDashedMousePointer, Trash2, Undo2, Upload, UserRound, X,
} from 'lucide-react';

const icons = {
    add: Plus, agent: Sparkles, all_links: Spline, arrange: Network, check: Check, clone: CopyPlus, close: X, code: Code, collapse: Minimize2, contact: UserRound, cookies: Cookie, copy: Copy, delete: Trash2, docs: BookOpen,
    download: Download, error: CircleAlert, expand: Maximize2, external: ExternalLink, fit: Scan, folder: ChevronRight, gallery: Globe, hidden: EyeOff, info: Info, link: Link, load: FolderOpen,
    material: Palette, menu: Menu, mesh: Box, new: FilePlus2, node: SlidersHorizontal, paste: ClipboardPaste, pause: Pause, pointer: MousePointer2, redo: Redo2, refresh: RefreshCw, save: Save,
    search: Search, select: SquareDashedMousePointer, settings: Settings2, undo: Undo2, upload: Upload, visible: Eye,
};

// Without a label it is only an ornament
export function Icon({ name, size = 16, label, className }) {
    const Drawing = icons[name];
    return <Drawing size={size} strokeWidth={1.75} className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
}
