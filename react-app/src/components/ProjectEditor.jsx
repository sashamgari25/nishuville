
import { useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  updateDoc,
  where
} from 'firebase/firestore';

import { db } from '../services/firebase.js';
import {
  buildProjectSearchIndex
} from '../utils/searchIndex.js';

const fieldStyle = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#10141c',
  color: '#eef4f1',
  border: '1px solid #42554e',
  borderRadius: 8,
  padding: '0.75rem',
  font: 'inherit'
};

const buttonStyle = {
  background: '#82b5a4',
  color: '#10141c',
  border: 0,
  borderRadius: 8,
  padding: '0.75rem 1rem',
  fontWeight: 600,
  cursor: 'pointer'
};

function splitValues(value) {
  return [...new Set(
    value.split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  )];
}

function makeSlug(value) {
  return value.toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function validateLink(value, label) {
  if (!value) return '';

  try {
    const url = new URL(value);

    if (!['https:', 'http:'].includes(url.protocol)) {
      throw new Error();
    }

    return url.href;
  } catch {
    throw new Error(`${label} must be a valid HTTP(S) URL.`);
  }
}

export default function ProjectEditor({
  project = null,
  onClose
}) {
  const editing = Boolean(project);

  const [title, setTitle] = useState(project?.title ?? '');
  const [description, setDescription] = useState(
    project?.description ?? ''
  );
  const [number, setNumber] = useState(
    String(project?.number ?? '')
  );
  const [image, setImage] = useState(project?.image ?? '');
  const [technologies, setTechnologies] = useState(
    (project?.technologies ?? []).join(', ')
  );
  const [tags, setTags] = useState(
    (project?.tags ?? []).join(', ')
  );
  const [github, setGithub] = useState(
    project?.links?.github ?? ''
  );
  const [live, setLive] = useState(
    project?.links?.live ?? ''
  );
  const [featured, setFeatured] = useState(
    project?.featured ?? false
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const cleanTitle = title.trim();
      const cleanDescription = description.trim();
      const cleanImage = image.trim();

      if (!cleanTitle || !cleanDescription) {
        throw new Error(
          'Project title and description are required.'
        );
      }

      if (
        cleanImage &&
        !cleanImage.startsWith('/assets/') &&
        !/^https?:\/\//i.test(cleanImage)
      ) {
        throw new Error(
          'Use an HTTP(S) image URL or a /assets/ path.'
        );
      }

      const parsedNumber = number.trim()
        ? Number(number)
        : null;

      if (
        parsedNumber !== null &&
        (!Number.isInteger(parsedNumber) ||
          parsedNumber < 1)
      ) {
        throw new Error(
          'Project number must be a positive whole number.'
        );
      }

      const newFields = {
        title: cleanTitle,
        description: cleanDescription,
        number: parsedNumber,
        image: cleanImage,
        technologies: splitValues(technologies),
        tags: splitValues(tags),
        links: {
          ...(project?.links ?? {}),
          github: validateLink(github.trim(), 'GitHub link'),
          live: validateLink(live.trim(), 'Live link')
        },
        featured
      };

      // The public homepage has exactly two featured slots.
      if (featured) {
        if (parsedNumber === null) {
          throw new Error('Featured projects need a project number.');
        }
        const featuredDocs = await getDocs(query(
          collection(db, 'projects'), where('featured', '==', true), limit(3)
        ));
        const otherFeatured = featuredDocs.docs.filter((item) => item.id !== project?.id);
        if (otherFeatured.length >= 2) {
          throw new Error('Both homepage featured slots are in use. Unfeature a project first.');
        }
      }

      const searchIndex = buildProjectSearchIndex(newFields);

      if (editing) {
        await updateDoc(
          doc(db, 'projects', project.id),
          {
            ...newFields,
            ...searchIndex
          }
        );
      } else {
        const id = makeSlug(cleanTitle);

        if (!id) {
          throw new Error(
            'Please enter a project title with letters or numbers.'
          );
        }

        const reference = doc(db, 'projects', id);

        await runTransaction(db, async (transaction) => {
          const existing = await transaction.get(reference);

          if (existing.exists()) {
            throw new Error(
              'A project with this title already exists.'
            );
          }

          transaction.set(reference, {
            id,
            ...newFields,
            ...searchIndex
          });
        });
      }

      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{
      background: '#1c2630',
      border: '1px solid #35433f',
      borderRadius: 12,
      padding: '1.25rem'
    }}>
      <header className="studio-form-header">
        <div>
          <p className="studio-eyebrow">PORTFOLIO EDITOR</p>
          <h2>{editing ? 'Edit project' : 'New project'}</h2>
          <p>Homepage slots are ordered by project number, smallest first.</p>
        </div>
        <button className="studio-button studio-button-ghost" type="button" onClick={onClose} disabled={saving}>← Back</button>
      </header>

      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gap: '1rem',
          marginTop: '1rem'
        }}
      >
        <label style={{ display: 'grid', gap: 6 }}>
          Project title
          <input
            style={fieldStyle}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          Description
          <textarea
            style={{
              ...fieldStyle,
              minHeight: 110,
              resize: 'vertical'
            }}
            value={description}
            onChange={(e) =>
              setDescription(e.target.value)
            }
            required
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          Project number
          <input
            style={fieldStyle}
            type="number"
            min="1"
            step="1"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="e.g. 3"
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          Project image URL or asset path
          <input
            style={fieldStyle}
            value={image}
            onChange={(e) => {
              setImage(e.target.value);
              setImageFailed(false);
            }}
            placeholder="/assets/project-image.png"
          />
        </label>

        {image.trim() && (
          <div>
            <p>Image preview</p>
            {!imageFailed ? (
              <img
                key={image}
                src={image}
                alt={`Preview for ${title}`}
                onError={() => setImageFailed(true)}
                style={{
                  display: 'block',
                  width: '100%',
                  maxWidth: 360,
                  aspectRatio: '16 / 9',
                  objectFit: 'cover',
                  borderRadius: 8,
                  marginTop: 8
                }}
              />
            ) : (
              <p role="status" style={{ color: '#ffb2b2' }}>
                Image could not be loaded.
                Check its URL or asset path.
              </p>
            )}
          </div>
        )}

        <label style={{ display: 'grid', gap: 6 }}>
          Technologies (comma-separated)
          <input
            style={fieldStyle}
            value={technologies}
            onChange={(e) =>
              setTechnologies(e.target.value)
            }
            placeholder="React, Firebase, JavaScript"
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          Tags (comma-separated)
          <input
            style={fieldStyle}
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Full-stack, Web development"
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          GitHub URL
          <input
            style={fieldStyle}
            type="url"
            value={github}
            onChange={(e) => setGithub(e.target.value)}
            placeholder="https://github.com/..."
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          Live website URL
          <input
            style={fieldStyle}
            type="url"
            value={live}
            onChange={(e) => setLive(e.target.value)}
            placeholder="https://..."
          />
        </label>

        <label style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) =>
              setFeatured(e.target.checked)
            }
          />
          Feature this project on the homepage (maximum two)
        </label>

        {error && (
          <p
            role="alert"
            style={{ color: '#ffb2b2' }}
          >
            {error}
          </p>
        )}

        <div style={{
          display: 'flex',
          gap: '0.75rem',
          flexWrap: 'wrap'
        }}>
          <button
            type="submit"
            style={buttonStyle}
            disabled={saving}
          >
            {saving
              ? 'Saving...'
              : editing
                ? 'Save changes'
                : 'Publish project'}
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            style={{
              ...buttonStyle,
              background: '#35433f',
              color: '#eef4f1'
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
