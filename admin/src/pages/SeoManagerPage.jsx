import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import api from '../services/api';

export default function SeoManagerPage() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.get('/api/admin/seo/audit').then((res) => setItems(res.data.items || []));
  }, []);

  const publicBase = (import.meta.env.VITE_API_URL || 'http://localhost:5200').replace(/\/$/, '');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Centralized SEO &amp; Sitemap Audit</h1>
          <p>Review meta titles, descriptions, duplicates, and dynamic XML sitemaps.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <a href={`${publicBase}/sitemap.xml`} target="_blank" rel="noreferrer" className="btn btn-outline">
            <ExternalLink size={14} /> sitemap.xml
          </a>
          <a href={`${publicBase}/robots.txt`} target="_blank" rel="noreferrer" className="btn btn-outline">
            <ExternalLink size={14} /> robots.txt
          </a>
          <a href={`${publicBase}/llms.txt`} target="_blank" rel="noreferrer" className="btn btn-outline">
            <ExternalLink size={14} /> llms.txt
          </a>
        </div>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>URL</th>
              <th>Meta Title</th>
              <th>Warnings</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={`${item.kind}-${item.id}`}>
                <td><span className="badge badge-gray">{item.kind}</span></td>
                <td>{item.slug}</td>
                <td>{item.seo?.metaTitle || <em>(Missing)</em>}</td>
                <td>
                  {item.warnings.length ? (
                    item.warnings.map((w) => (
                      <span key={w} className="badge badge-red" style={{ marginRight: 4 }}>{w}</span>
                    ))
                  ) : (
                    <span className="badge badge-green">Healthy</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
