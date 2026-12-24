import { Fragment } from 'react';

const ROW_BASE = { height: 36, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: '0 12px 0 42px', gap: 11 };

function ListaItemRow({ it }) {
  if (it.locked) {
    return (
      <div style={ROW_BASE}>
        <div style={{ width: 20, height: 20, borderRadius: 5, background: 'rgba(240,230,220,.18)', flex: 'none' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ font: '500 13.5px/1.2 Poppins,sans-serif', color: '#8b93a0', textDecoration: 'line-through', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</div>
          <div style={{ font: '400 9.5px/1.2 Poppins,sans-serif', color: '#727b88', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.hint}</div>
        </div>
        <div style={{ font: "600 11.5px/1 'IBM Plex Mono',monospace", color: '#8b93a0', flex: 'none' }}>{it.lockedTotal}</div>
      </div>
    );
  }
  return (
    <div style={ROW_BASE}>
      {it.pending && (
        <div onClick={it.onToggle} style={{ width: 20, height: 20, borderRadius: 5, border: '1.5px solid rgba(240,230,220,.35)', flex: 'none', cursor: 'pointer' }} />
      )}
      {it.done && (
        <div
          onClick={it.onToggle}
          style={{
            width: 20, height: 20, borderRadius: 5, background: '#f97a5a', flex: 'none', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: '#fff', font: '600 11px/1 Poppins,sans-serif', cursor: 'pointer',
          }}
        >✓</div>
      )}
      <div onClick={it.onCompare} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
        <div style={{ font: '500 13.5px/1.2 Poppins,sans-serif', color: '#f4efe6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</div>
        <div style={{ font: '400 9.5px/1.2 Poppins,sans-serif', color: '#98a0ac', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.hint}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>
        <div onClick={it.onDec} style={{ font: '500 15px/1 Poppins,sans-serif', color: '#8b93a0', cursor: 'pointer', userSelect: 'none', width: 12, textAlign: 'center' }}>−</div>
        <div style={{ font: "500 11.5px/1 'IBM Plex Mono',monospace", color: '#f4efe6', minWidth: 36, textAlign: 'center' }}>{it.qtyLabel}</div>
        <div onClick={it.onInc} style={{ font: '500 15px/1 Poppins,sans-serif', color: '#f97a5a', cursor: 'pointer', userSelect: 'none', width: 12, textAlign: 'center' }}>+</div>
      </div>
    </div>
  );
}

function CategoriaHeaderRow({ g }) {
  return (
    <div style={{ ...ROW_BASE, padding: '8px 14px 0 42px', gap: 9 }}>
      <div style={{
        width: 20, height: 20, borderRadius: 6, background: g.color, display: 'flex', alignItems: 'center',
        justifyContent: 'center', font: '600 8px/1 Poppins,sans-serif', color: '#fff', flex: 'none',
      }}>{g.initials}</div>
      <div style={{ flex: 1, font: '600 10.5px/1 Poppins,sans-serif', letterSpacing: '.14em', textTransform: 'uppercase', color: '#e8dfd6' }}>{g.name}</div>
      <div style={{ font: "500 10.5px/1 'IBM Plex Mono',monospace", color: '#8b93a0' }}>{g.countLabel}</div>
    </div>
  );
}

export default function ListaScreen({ resumenLista, estimadoLabel, grupos, comprarDeNuevo, onOpenScan, onOpenAdd }) {
  return (
    <>
      <div style={{ background: '#f0e6dc', padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 22px 20px', borderRadius: '0 0 26px 26px', flex: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ width: 34, height: 34, borderRadius: 999, background: '#e3d4c6' }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ font: '600 17px/1.2 Poppins,sans-serif', color: '#3d4653' }}>Lista de la casa</div>
            <div style={{ font: '400 11.5px/1.3 Poppins,sans-serif', color: '#8b8079', marginTop: 3 }}>{resumenLista}</div>
            {estimadoLabel && (
              <div style={{ font: "600 11.5px/1.3 'IBM Plex Mono',monospace", color: '#f97a5a', marginTop: 4 }}>{estimadoLabel}</div>
            )}
          </div>
          <div style={{ width: 34, height: 34 }} />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{
          position: 'relative',
          paddingBottom: 30,
          flex: 1,
          backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent 35px, rgba(240,230,220,.16) 35px, rgba(240,230,220,.16) 36px)',
        }}>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 30, width: 1, background: 'rgba(249,122,90,.4)' }} />
          {grupos.map(g => (
            <Fragment key={g.id}>
              <CategoriaHeaderRow g={g} />
              {g.items.map(it => <ListaItemRow key={it.id} it={it} />)}
            </Fragment>
          ))}
        </div>

        {comprarDeNuevo.length > 0 && (
          <div>
            <div style={{ font: '600 11px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase', color: '#9aa3af', padding: '0 4px 10px' }}>
              Comprar de nuevo
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {comprarDeNuevo.map((fq, i) => (
                <div
                  key={i}
                  onClick={fq.onAdd}
                  style={{ padding: '9px 13px', borderRadius: 999, background: 'rgba(255,255,255,.1)', color: '#f0e6dc', font: '500 11.5px/1 Poppins,sans-serif', cursor: 'pointer' }}
                >
                  {fq.label}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '8px 20px 4px', flex: 'none', display: 'flex', gap: 9 }}>
        <div
          onClick={onOpenAdd}
          style={{
            flex: 1, background: '#f97a5a', borderRadius: 999, padding: 15, textAlign: 'center', color: '#fff',
            font: '600 12.5px/1 Poppins,sans-serif', letterSpacing: '.1em', textTransform: 'uppercase',
            cursor: 'pointer', boxShadow: '0 6px 16px rgba(249,122,90,.35)',
          }}
        >
          Agregar insumo
        </div>
        <div
          onClick={onOpenScan}
          style={{
            width: 52, borderRadius: 999, background: '#fff', display: 'flex', alignItems: 'center',
            justifyContent: 'center', cursor: 'pointer', boxShadow: '0 6px 16px rgba(0,0,0,.18)', flex: 'none',
          }}
        >
          <div style={{ display: 'flex', gap: 1.5, alignItems: 'stretch', height: 16 }}>
            {[2, 1, 3, 1, 2, 1].map((w, i) => (
              <div key={i} style={{ width: w, background: '#3d4653' }} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
