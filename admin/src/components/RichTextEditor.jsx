import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code,
  Code2,
  Eye,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Strikethrough,
  Underline,
  Upload,
  X,
} from 'lucide-react';
import api from '../services/api';

const IMAGE_ASPECT_PRESETS = [
  { id: '16/7', label: 'Hero Banner (16:7)', style: 'width:100%;aspect-ratio:16/7;object-fit:cover;' },
  { id: '16/9', label: 'Gallery (16:9)', style: 'width:100%;aspect-ratio:16/9;object-fit:cover;' },
  { id: '4/3', label: 'Standard (4:3)', style: 'width:100%;aspect-ratio:4/3;object-fit:cover;' },
  { id: '1/1', label: 'Square (1:1)', style: 'width:min(360px,100%);aspect-ratio:1/1;object-fit:cover;' },
  { id: '9/16', label: 'Portrait (9:16)', style: 'width:min(280px,100%);aspect-ratio:9/16;object-fit:cover;' },
];

export default function RichTextEditor({
  value = '',
  onChange,
  quickLinks = [],
  placeholder = 'Write content...',
  uploadCategory = 'blog',
}) {
  const [mode, setMode] = useState('visual');
  const [blockFormat, setBlockFormat] = useState('p');
  const [linkOpen, setLinkOpen] = useState(false);
  const [anchorText, setAnchorText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const [imgOpen, setImgOpen] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const [imgAlt, setImgAlt] = useState('');
  const [imgAspect, setImgAspect] = useState('16/9');
  const [uploading, setUploading] = useState(false);

  const visualRef = useRef(null);
  const savedRangeRef = useRef(null);

  useEffect(() => {
    if (mode === 'visual' && visualRef.current) {
      if (visualRef.current.innerHTML !== (value || '')) {
        visualRef.current.innerHTML = value || '';
      }
    }
  }, [mode, value]);

  const syncHtml = () => {
    if (visualRef.current) {
      onChange(visualRef.current.innerHTML);
    }
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      return sel.toString().trim();
    }
    savedRangeRef.current = null;
    return '';
  };

  const restoreAndInsertHtml = (html) => {
    if (mode === 'visual' && visualRef.current) {
      visualRef.current.focus();
      const sel = window.getSelection();
      if (savedRangeRef.current) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
      document.execCommand('insertHTML', false, html);
      syncHtml();
    } else {
      onChange(`${value || ''}\n${html}`);
    }
    savedRangeRef.current = null;
  };

  const detectBlockFormat = () => {
    if (mode !== 'visual' || !visualRef.current) return;
    try {
      const raw = (document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
      if (['h1', 'h2', 'h3', 'h4', 'p', 'div'].includes(raw)) {
        setBlockFormat(raw === 'div' ? 'p' : raw);
      } else {
        setBlockFormat('p');
      }
    } catch {
      setBlockFormat('p');
    }
  };

  const execFormat = (cmd, val = null) => {
    if (!visualRef.current) return;
    visualRef.current.focus();
    document.execCommand(cmd, false, val);
    syncHtml();
    detectBlockFormat();
  };

  const handleBlockChange = (e) => {
    const next = e.target.value;
    if (!visualRef.current) return;
    visualRef.current.focus();
    if (savedRangeRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
      savedRangeRef.current = null;
    }
    const tagMap = {
      p: '<p>',
      h1: '<h1>',
      h2: '<h2>',
      h3: '<h3>',
      h4: '<h4>',
    };
    document.execCommand('formatBlock', false, tagMap[next] || '<p>');
    setBlockFormat(next);
    syncHtml();
  };

  const openLinkPopover = () => {
    const selectedText = saveSelection();
    setAnchorText(selectedText);
    setLinkUrl('');
    setImgOpen(false);
    setLinkOpen(true);
  };

  const openImagePopover = () => {
    saveSelection();
    setImgUrl('');
    setImgAlt('');
    setLinkOpen(false);
    setImgOpen(true);
  };

  const applyCustomLink = (e) => {
    e.preventDefault();
    const url = linkUrl.trim();
    if (!url) return;
    const text = anchorText.trim() || url;
    restoreAndInsertHtml(
      `<a href="${url}" style="color:#1e4d3b;text-decoration:underline;font-weight:500;">${text}</a>`
    );
    setLinkOpen(false);
    setAnchorText('');
    setLinkUrl('');
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('files', file);
      fd.append('category', uploadCategory);
      const { data } = await api.post('/api/admin/media/upload', fd);
      const uploaded = data.items?.[0]?.webpUrl || data.items?.[0]?.url || '';
      if (uploaded) {
        setImgUrl(uploaded);
        if (!imgAlt) setImgAlt(file.name.replace(/\.[^.]+$/, ''));
      }
    } finally {
      setUploading(false);
    }
  };

  const applyInsertImage = (e) => {
    e.preventDefault();
    const url = imgUrl.trim();
    if (!url) return;
    const alt = imgAlt.trim().replace(/"/g, '&quot;');
    const preset = IMAGE_ASPECT_PRESETS.find((p) => p.id === imgAspect) || IMAGE_ASPECT_PRESETS[1];
    restoreAndInsertHtml(
      `<img src="${url}" alt="${alt}" data-aspect="${preset.id}" style="${preset.style}max-width:100%;border-radius:12px;margin:1rem 0;display:block;" />`
    );
    setImgOpen(false);
    setImgUrl('');
    setImgAlt('');
  };

  return (
    <div className="rte-wrap" style={{ position: 'relative' }}>
      <div className="rte-top-bar">
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'visual' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('visual')}
          >
            <Eye size={13} /> Visual Editor
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'html' ? 'btn-dark' : 'btn-outline'}`}
            onClick={() => setMode('html')}
          >
            <Code2 size={13} /> HTML Code
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, position: 'relative' }}>
          <button type="button" className="btn btn-sm btn-primary" onClick={openLinkPopover}>
            <LinkIcon size={13} /> + Insert Link
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={openImagePopover}>
            <ImageIcon size={13} /> + Insert Image
          </button>

          {linkOpen && (
            <div className="rte-link-popover" onClick={(e) => e.stopPropagation()}>
              <div className="rte-link-popover__head">
                <strong>Insert Custom Link</strong>
                <button type="button" onClick={() => setLinkOpen(false)} aria-label="Close">
                  <X size={15} />
                </button>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                <div className="field">
                  <label>Anchor Text (Displayed text)</label>
                  <input
                    value={anchorText}
                    onChange={(e) => setAnchorText(e.target.value)}
                    placeholder="Highlight text or type anchor..."
                  />
                </div>
                <div className="field">
                  <label>Link URL (Destination) *</label>
                  <input
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="e.g. /doctors or https://..."
                    autoFocus
                  />
                </div>
                {quickLinks.length > 0 && (
                  <div className="field">
                    <label>Quick Internal Page</label>
                    <select
                      value=""
                      onChange={(e) => {
                        const chosen = quickLinks.find((q) => q.url === e.target.value);
                        if (!chosen) return;
                        setLinkUrl(chosen.url);
                        if (!anchorText.trim()) setAnchorText(chosen.label);
                      }}
                    >
                      <option value="">Choose site page / service / location...</option>
                      {quickLinks.map((q) => (
                        <option key={`${q.group}-${q.url}`} value={q.url}>
                          [{q.group}] {q.label} ({q.url})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setLinkOpen(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={applyCustomLink}
                    disabled={!linkUrl.trim()}
                  >
                    Insert Link
                  </button>
                </div>
              </div>
            </div>
          )}

          {imgOpen && (
            <div className="rte-link-popover" style={{ width: 390 }} onClick={(e) => e.stopPropagation()}>
              <div className="rte-link-popover__head">
                <strong>Upload &amp; Insert Image</strong>
                <button type="button" onClick={() => setImgOpen(false)} aria-label="Close">
                  <X size={15} />
                </button>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', justifyContent: 'center' }}>
                  <Upload size={14} /> {uploading ? 'Uploading...' : 'Choose Image from PC'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleImageUpload(e.target.files?.[0])}
                  />
                </label>

                <div className="field">
                  <label>Display Size / Aspect Ratio (Frontend)</label>
                  <div className="rte-ratio-pills">
                    {IMAGE_ASPECT_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`rte-ratio-pill ${imgAspect === p.id ? 'is-active' : ''}`}
                        onClick={() => setImgAspect(p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {imgUrl && (
                  <img
                    src={imgUrl}
                    alt={imgAlt || 'Preview'}
                    style={{
                      width: '100%',
                      aspectRatio: imgAspect,
                      maxHeight: 150,
                      objectFit: 'cover',
                      borderRadius: 8,
                    }}
                  />
                )}
                <div className="field">
                  <label>Image URL *</label>
                  <input
                    value={imgUrl}
                    onChange={(e) => setImgUrl(e.target.value)}
                    placeholder="/uploads/... or /images/..."
                  />
                </div>
                <div className="field">
                  <label>Alt Text (SEO)</label>
                  <input
                    value={imgAlt}
                    onChange={(e) => setImgAlt(e.target.value)}
                    placeholder="Describe the image..."
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setImgOpen(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={applyInsertImage}
                    disabled={!imgUrl.trim() || uploading}
                  >
                    Insert Image
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {mode === 'visual' ? (
        <>
          <div className="rte-toolbar">
            <select
              className="rte-block-select"
              value={blockFormat}
              onMouseDown={saveSelection}
              onChange={handleBlockChange}
              title="Text style"
              aria-label="Text style"
            >
              <option value="h1">Heading 1</option>
              <option value="h2">Heading 2</option>
              <option value="h3">Heading 3</option>
              <option value="h4">Heading 4</option>
              <option value="p">Normal</option>
            </select>
            <span className="rte-toolbar-divider" />
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('bold')} title="Bold"><Bold size={14} /></button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('italic')} title="Italic"><Italic size={14} /></button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('underline')} title="Underline"><Underline size={14} /></button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('strikeThrough')} title="Strikethrough"><Strikethrough size={14} /></button>
            <span className="rte-toolbar-divider" />
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('insertOrderedList')} title="Numbered List"><ListOrdered size={14} /></button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('insertUnorderedList')} title="Bullet List"><List size={14} /></button>
            <span className="rte-toolbar-divider" />
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('formatBlock', '<blockquote>')} title="Quote"><Quote size={14} /></button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execFormat('formatBlock', '<pre>')} title="Code Block"><Code size={14} /></button>
          </div>
          <div
            ref={visualRef}
            className="rte-editable"
            contentEditable
            suppressContentEditableWarning
            data-placeholder={placeholder}
            onMouseUp={() => { saveSelection(); detectBlockFormat(); }}
            onKeyUp={() => { saveSelection(); detectBlockFormat(); }}
            onFocus={detectBlockFormat}
            onInput={syncHtml}
          />
        </>
      ) : (
        <textarea
          rows={10}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          style={{ border: 'none', borderRadius: 0, width: '100%', padding: '0.85rem' }}
        />
      )}
    </div>
  );
}
