import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Save,
  Send,
} from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import MarkdownEditor from '../components/editor/MarkdownEditor';
import TagSelector from '../components/editor/TagSelector';
import { countWords, estimateReadingTime, extractErrorMessage, isSafeUrl } from '../utils/formatters';

export const PostEditor = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [currentStatus, setCurrentStatus] = useState('draft');
  const [availableTags, setAvailableTags] = useState([]);
  const [metaOpen, setMetaOpen] = useState(true);
  const [coverError, setCoverError] = useState(false);

  const [loading, setLoading] = useState(isEditing);
  const [accessDenied, setAccessDenied] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setCoverError(false);
  }, [coverImage]);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/tags')
      .then(({ data }) => {
        if (!cancelled && Array.isArray(data?.tags)) {
          setAvailableTags(data.tags);
        }
      })
      .catch(() => {
        // Non-fatal: users can still type and create new tags
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isEditing) {
      setTitle('');
      setContent('');
      setCoverImage('');
      setSelectedTags([]);
      setCurrentStatus('draft');
      setAccessDenied('');
      setError('');
      setSuccessMsg('');
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setAccessDenied('');
    setError('');

    api
      .get(`/posts/id/${id}`)
      .then(({ data }) => {
        if (!cancelled && data?.post) {
          const post = data.post;
          setTitle(post.title || '');
          setContent(post.content || '');
          setCoverImage(post.coverImage || '');
          setCurrentStatus(post.status || 'draft');
          setSelectedTags((post.tags || []).map((t) => t.slug));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err?.response?.status === 403) {
            setAccessDenied('You do not have permission to edit another author’s post.');
          } else if (err?.response?.status === 404 || err?.response?.status === 400) {
            setAccessDenied('The post you tried to edit could not be found.');
          } else {
            setError(extractErrorMessage(err, 'Unable to load post for editing.'));
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEditing]);

  const handleTagCreated = (newTag) => {
    setAvailableTags((prev) => {
      if (prev.some((t) => t.slug === newTag.slug)) return prev;
      return [...prev, newTag].sort((a, b) => a.name.localeCompare(b.name));
    });
  };

  const validateForSave = (targetStatus) => {
    if (!title.trim() || title.trim().length < 3) {
      return 'Article title must be at least 3 characters.';
    }
    if (!content.trim() || content.trim().length < 10) {
      return 'Article content must be at least 10 characters.';
    }
    if (coverImage.trim() && !isSafeUrl(coverImage.trim())) {
      return 'Cover image must be a valid http:// or https:// URL.';
    }
    if (targetStatus === 'published' && selectedTags.length === 0) {
      setMetaOpen(true);
      return 'Please add at least one tag before publishing your article.';
    }
    return '';
  };

  const handleSave = async (targetStatus) => {
    setError('');
    setSuccessMsg('');

    const validationError = validateForSave(targetStatus);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content,
        coverImage: coverImage.trim(),
        tags: selectedTags,
        status: targetStatus,
      };

      const { data } = isEditing
        ? await api.put(`/posts/${id}`, payload)
        : await api.post('/posts', payload);

      const saved = data?.post;
      setCurrentStatus(saved?.status || targetStatus);

      if (targetStatus === 'published' && saved?.slug) {
        showToast('Article published successfully!', 'success');
        navigate(`/post/${saved.slug}`, { replace: true });
      } else if (!isEditing && saved?._id) {
        showToast('Draft saved!', 'success');
        navigate(`/editor/${saved._id}`, { replace: true });
        setSuccessMsg('Draft saved! You can keep writing or publish when ready.');
      } else {
        showToast('Draft updated.', 'success');
        setSuccessMsg('Draft updated successfully.');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save your article.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading editor…" fullPage />;
  }

  if (accessDenied) {
    return (
      <section className="page-section">
        <div className="container">
          <EmptyState
            title="Access denied"
            description={accessDenied}
            action={
              <Link to="/dashboard" className="btn btn-primary">
                Return to dashboard
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const words = countWords(content);
  const readingTime = estimateReadingTime(content);

  return (
    <section className="editor-page">
      <div className="container">
        <div className="editor-topbar">
          <div className="editor-topbar-left">
            <Link to="/dashboard" className="btn btn-ghost btn-sm">
              <ArrowLeft size={16} aria-hidden="true" />
              Dashboard
            </Link>
            <h1 className="editor-heading">{isEditing ? 'Edit Article' : 'New Article'}</h1>
            <span
              className={`status-badge ${
                currentStatus === 'published' ? 'status-published' : 'status-draft'
              }`}
            >
              <span className="status-dot" aria-hidden="true" />
              {currentStatus}
            </span>
            <span className="editor-stats-pill">
              {words} words · {readingTime}
            </span>
          </div>

          <div className="editor-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={saving}
              onClick={() => handleSave('draft')}
            >
              <Save size={14} aria-hidden="true" />
              {saving ? 'Saving…' : currentStatus === 'published' ? 'Move to Draft' : 'Save Draft'}
            </button>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={saving}
              onClick={() => handleSave('published')}
            >
              <Send size={14} aria-hidden="true" />
              {saving
                ? 'Publishing…'
                : currentStatus === 'published'
                ? 'Update & Publish'
                : 'Publish'}
            </button>
          </div>
        </div>

        <div className="editor-surface">
          {error && <ErrorMessage message={error} onDismiss={() => setError('')} />}
          {successMsg && (
            <ErrorMessage type="success" message={successMsg} onDismiss={() => setSuccessMsg('')} />
          )}

          <div>
            <label htmlFor="post-title" className="sr-only">
              Article title
            </label>
            <input
              id="post-title"
              type="text"
              className="editor-title-input"
              placeholder="Write a clear, engaging article title…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={160}
            />
          </div>

          <div>
            <button
              type="button"
              className="editor-meta-toggle"
              onClick={() => setMetaOpen((prev) => !prev)}
              aria-expanded={metaOpen}
            >
              <ImageIcon size={15} aria-hidden="true" />
              Cover image &amp; tags ({selectedTags.length} selected)
              {metaOpen ? (
                <ChevronUp size={15} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} aria-hidden="true" />
              )}
            </button>

            {metaOpen && (
              <div className="editor-meta-grid" style={{ marginTop: '0.75rem' }}>
                <div className="form-group">
                  <label htmlFor="post-cover" className="form-label">
                    Cover image URL (optional)
                  </label>
                  <input
                    id="post-cover"
                    type="url"
                    className="form-input"
                    placeholder="https://images.unsplash.com/…"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                  />
                  <span className="form-hint">Use a direct http:// or https:// image link.</span>
                  {coverImage.trim() && isSafeUrl(coverImage.trim()) && !coverError && (
                    <img
                      src={coverImage.trim()}
                      alt="Cover preview"
                      className="editor-cover-preview"
                      onError={() => setCoverError(true)}
                    />
                  )}
                  {coverError && (
                    <span className="form-error">
                      Unable to preview this image URL. Check that it points directly to an image.
                    </span>
                  )}
                </div>

                <TagSelector
                  availableTags={availableTags}
                  selectedSlugs={selectedTags}
                  onChange={setSelectedTags}
                  onTagCreated={handleTagCreated}
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="post-content"
              className="form-label"
              style={{ display: 'block', marginBottom: '0.5rem' }}
            >
              Markdown Content
            </label>
            <MarkdownEditor value={content} onChange={setContent} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default PostEditor;
