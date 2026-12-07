// ManageItems.js
// Admin adds, edits, activates/deactivates registration items
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const BASE = 'http://localhost:8000/api/Fees';

function ManageItems() {
  const navigate = useNavigate();
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [message, setMessage]   = useState({ text:'', type:'' });
  const [newItem, setNewItem]   = useState({ name:'', description:'' });
  const [editId, setEditId]     = useState(null);
  const [editData, setEditData] = useState({ name:'', description:'', is_active:true });

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch(`${BASE}/registration-items/`);
      const data = await res.json();
      if (data.success) setItems(data.items);
    } catch { setMessage({ text:'Cannot connect to server', type:'error' }); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleAdd = async () => {
    if (!newItem.name.trim()) {
      setMessage({ text:'Item name is required.', type:'error' }); return;
    }
    try {
      const res  = await fetch(`${BASE}/registration-items/add/`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          ...newItem,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text:'✅ Item added!', type:'success' });
        setNewItem({ name:'', description:'' });
        fetchItems();
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setEditData({ name:item.name, description:item.description||'', is_active:item.is_active });
  };

  const handleSaveEdit = async (id) => {
    try {
      const res  = await fetch(`${BASE}/registration-items/update/${id}/`, {
        method:'PUT',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          ...editData,
          actor_role: localStorage.getItem('userRole') || '',
          actor_username: localStorage.getItem('user') || ''
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ text:'✅ Item updated!', type:'success' });
        setEditId(null);
        fetchItems();
      } else setMessage({ text:`❌ ${data.error}`, type:'error' });
    } catch { setMessage({ text:'❌ Server error', type:'error' }); }
  };

  // NOTE: the old handleToggle (soft hide/show via IS_ACTIVE) was
  // replaced by handleDelete above — per item #6, a real delete instead
  // of a "hide" that left the item sitting in the database forever.

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    try {
      const actorRole = localStorage.getItem('userRole') || '';
      const actorUser = localStorage.getItem('user') || '';
      const res = await fetch(
        `${BASE}/registration-items/delete/${item.id}/?actor_role=${encodeURIComponent(actorRole)}&actor_username=${encodeURIComponent(actorUser)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (data.success) {
        setMessage({ text: '✅ Item deleted!', type: 'success' });
        fetchItems();
      } else {
        setMessage({ text: `❌ ${data.error}`, type: 'error' });
      }
    } catch { setMessage({ text: '❌ Server error', type: 'error' }); }
  };

  const card = { background:'white', borderRadius:14,
    boxShadow:'0 2px 10px rgba(0,0,0,0.06)', overflow:'hidden', marginBottom:20 };
  const hdr  = (bg) => ({
    background:bg, color:'white',
    padding:'14px 20px', fontWeight:700, fontSize:15
  });
  const inp  = {
    width:'100%', padding:'10px 14px',
    border:'2px solid #e2e8f0', borderRadius:8,
    fontSize:14, boxSizing:'border-box'
  };

  return (
    <div style={{ padding:'24px 28px 80px', background:'#f8fafc', minHeight:'100vh' }}>

      {/* header */}
      <div style={{
        background:'linear-gradient(135deg,#1e3a8a,#3b82f6)',
        color:'white', borderRadius:14, padding:'16px 24px',
        marginBottom:24, display:'flex',
        justifyContent:'space-between', alignItems:'center'
      }}>
        <div>
          <div style={{ fontSize:20, fontWeight:700 }}>Registration Items</div>
        </div>
        <button onClick={() => navigate(-1)} style={{
          background:'rgba(255,255,255,0.2)', color:'white', border:'none',
          padding:'8px 18px', borderRadius:20, cursor:'pointer', fontSize:13
        }}>← Back</button>
      </div>

      {message.text && (
        <div style={{
          padding:'12px 18px', borderRadius:10, marginBottom:16, fontWeight:600,
          background: message.type==='success' ? '#dcfce7' : '#fee2e2',
          color:       message.type==='success' ? '#166534' : '#991b1b',
          border:`1px solid ${message.type==='success' ? '#86efac' : '#fca5a5'}`
        }}>{message.text}</div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

        {/* Add new item */}
        <div style={card}>
          <div style={hdr('linear-gradient(135deg,#064e3b,#10b981)')}>
            Add New Item
          </div>
          <div style={{ padding:24, display:'flex', flexDirection:'column', gap:14 }}>
            <div>
              <label style={{ fontWeight:600, fontSize:13, color:'#1e293b',
                display:'block', marginBottom:6 }}>Item Name *</label>
              <input style={inp}
                value={newItem.name}
                onChange={e => setNewItem(p => ({ ...p, name:e.target.value }))} />
            </div>
            <div>
              <label style={{ fontWeight:600, fontSize:13, color:'#1e293b',
                display:'block', marginBottom:6 }}>Description</label>
              <input style={inp}
                value={newItem.description}
                onChange={e => setNewItem(p => ({ ...p, description:e.target.value }))} />
            </div>
            <button onClick={handleAdd} style={{
              background:'linear-gradient(135deg,#10b981,#059669)',
              color:'white', border:'none', padding:'12px',
              borderRadius:8, fontWeight:700, fontSize:14, cursor:'pointer'
            }}>
              Add Item
            </button>
          </div>
        </div>

        {/* Current items */}
        <div style={card}>
          <div style={hdr('#1e293b')}>
            Current Items ({items.filter(i=>i.is_active).length} active)
          </div>

          {loading ? (
            <div style={{ textAlign:'center', padding:40, color:'#94a3b8' }}>Loading...</div>
          ) : items.length === 0 ? (
            <div style={{ textAlign:'center', padding:40, color:'#94a3b8', fontStyle:'italic' }}>
              No items yet. Add one.
            </div>
          ) : (
            items.map(item => (
              <div key={item.id} style={{
                padding:'14px 20px',
                borderBottom:'1px solid #f1f5f9',
                background: item.is_active ? 'white' : '#fafafa',
                opacity: item.is_active ? 1 : 0.6
              }}>
                {editId === item.id ? (
                  /* Edit mode */
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    <input style={{ ...inp, marginBottom:0 }}
                      value={editData.name}
                      onChange={e => setEditData(p => ({ ...p, name:e.target.value }))} />
                    <input style={{ ...inp, marginBottom:0 }}
                      placeholder="Description"
                      value={editData.description}
                      onChange={e => setEditData(p => ({ ...p, description:e.target.value }))} />
                    <div style={{ display:'flex', gap:8 }}>
                      <button onClick={() => handleSaveEdit(item.id)} style={{
                        flex:1, background:'#10b981', color:'white', border:'none',
                        padding:'8px', borderRadius:6, fontWeight:600, cursor:'pointer'
                      }}>Save</button>
                      <button onClick={() => setEditId(null)} style={{
                        flex:1, background:'#6c757d', color:'white', border:'none',
                        padding:'8px', borderRadius:6, fontWeight:600, cursor:'pointer'
                      }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  /* View mode */
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, color:'#1e293b', fontSize:14 }}>
                        {item.name}
                      </div>
                      {item.description && (
                        <div style={{ fontSize:12, color:'#64748b' }}>{item.description}</div>
                      )}
                    </div>
                    <button onClick={() => handleEdit(item)} style={{
                      background:'#3b82f6', color:'white', border:'none',
                      padding:'5px 12px', borderRadius:6, fontSize:11,
                      fontWeight:600, cursor:'pointer'
                    }}>EDIT</button>
                    <button onClick={() => handleDelete(item)} style={{
                      background:'#ef4444',
                      color:'white', border:'none',
                      padding:'5px 12px', borderRadius:6, fontSize:11,
                      fontWeight:600, cursor:'pointer'
                    }}>DELETE</button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default ManageItems;
