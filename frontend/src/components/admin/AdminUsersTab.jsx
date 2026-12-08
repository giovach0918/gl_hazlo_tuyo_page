import React, { useState, useMemo } from 'react';
import { clientService } from '../../services/clientService';

/**
 * AdminUsersTab
 * Gestión administrativa de Cuentas:
 * - Suspensión / Reactivación sin pérdida de historial de pedidos
 * - Asignación de rol operativo ('cliente', 'despachador', 'admin')
 * - Desbloqueo inmediato de cuentas bloqueadas por intentos fallidos de login
 * - Consulta de suscriptores del Newsletter
 */
export function AdminUsersTab({
  clients = [],
  subscribers = [],
  currentAdminId,
  onUsersChanged,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('Todos');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [busyId, setBusyId] = useState(null);
  const [suspendingClient, setSuspendingClient] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      if (roleFilter !== 'Todos' && c.rol !== roleFilter) return false;
      if (statusFilter === 'Activos' && !c.activo) return false;
      if (statusFilter === 'Suspendidos' && c.activo) return false;
      if (
        statusFilter === 'Bloqueados' &&
        !c.login_bloqueado &&
        Number(c.intentos_fallidos_login || 0) === 0
      ) {
        return false;
      }

      if (searchTerm.trim() !== '') {
        const q = searchTerm.trim().toLowerCase();
        const haystack = [c.nombres, c.apellidos, c.correo, c.documento, c.telefono]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [clients, roleFilter, statusFilter, searchTerm]);

  const handleRoleChange = async (client, nextRole) => {
    if (!nextRole || nextRole === client.rol) return;
    setBusyId(client.id_cliente);
    setFeedback({ type: '', text: '' });
    try {
      await clientService.updateRole(client.id_cliente, { rol: nextRole });
      setFeedback({
        type: 'success',
        text: `Rol de ${client.correo} actualizado a "${nextRole}".`,
      });
      await onUsersChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No fue posible actualizar el rol.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmSuspend = async (e) => {
    e.preventDefault();
    if (!suspendingClient) return;
    setBusyId(suspendingClient.id_cliente);
    setFeedback({ type: '', text: '' });
    try {
      await clientService.updateAccountStatus(suspendingClient.id_cliente, {
        activo: false,
        motivo_suspension: suspendReason.trim() || 'Suspensión administrativa preventiva',
      });
      setFeedback({
        type: 'success',
        text: `Cuenta de ${suspendingClient.correo} suspendida (su historial de pedidos se conserva intacto).`,
      });
      setSuspendingClient(null);
      setSuspendReason('');
      await onUsersChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No se pudo suspender la cuenta.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReactivate = async (client) => {
    setBusyId(client.id_cliente);
    setFeedback({ type: '', text: '' });
    try {
      await clientService.updateAccountStatus(client.id_cliente, {
        activo: true,
      });
      setFeedback({
        type: 'success',
        text: `Cuenta de ${client.correo} reactivada exitosamente.`,
      });
      await onUsersChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No se pudo reactivar la cuenta.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlockLogin = async (client) => {
    setBusyId(client.id_cliente);
    setFeedback({ type: '', text: '' });
    try {
      await clientService.unlockLogin(client.id_cliente);
      setFeedback({
        type: 'success',
        text: `Intentos de inicio de sesión restablecidos para ${client.correo}.`,
      });
      await onUsersChanged?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'No fue posible desbloquear la cuenta.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-label="Gestión de clientes, roles y seguridad" className="space-y-6">
      <div className="bg-white rounded-3xl border border-zinc-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-corporativa font-black text-marca-negro">
              Directorio de Cuentas, Roles y Seguridad ({filteredClients.length})
            </h2>
            <p className="text-xs text-marca-gris mt-0.5">
              Suspende cuentas con revocación inmediata de sesión sin eliminar jamás sus pedidos históricos, asigna despachadores o desbloquea accesos.
            </p>
          </div>

          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar nombre, correo o documento..."
            className="w-full md:w-80 min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-marca-crema/40 focus:bg-white text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {['Todos', 'cliente', 'despachador', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-corporativa font-black uppercase tracking-wider ${
                  roleFilter === r
                    ? 'bg-marca-primario text-white'
                    : 'bg-marca-crema/60 text-marca-gris border border-zinc-200'
                }`}
              >
                {r === 'Todos' ? 'Todos los Roles' : r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap sm:ml-auto">
            {['Todos', 'Activos', 'Suspendidos', 'Bloqueados'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-corporativa font-bold ${
                  statusFilter === st
                    ? 'bg-[#0A0B26] text-white'
                    : 'bg-white text-marca-gris border border-zinc-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback.text && (
        <div
          role="status"
          className={`p-4 rounded-2xl text-sm font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {suspendingClient && (
        <form
          onSubmit={handleConfirmSuspend}
          className="bg-red-50/80 border-2 border-red-200 rounded-3xl p-6 space-y-4 shadow-md"
        >
          <div>
            <h3 className="text-base font-corporativa font-black text-red-900">
              Suspender cuenta de {suspendingClient.nombres} {suspendingClient.apellidos} (
              {suspendingClient.correo})
            </h3>
            <p className="text-xs text-red-800 mt-1">
              Su token JWT activo quedará invalidado al instante y no podrá iniciar sesión, pero todos sus pedidos y datos contables permanecerán intactos.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              maxLength={255}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Motivo de suspensión (ej: Revisión de seguridad / Solicitud del titular)"
              className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-red-300 bg-white text-sm text-marca-negro"
            />
            <button
              type="button"
              onClick={() => {
                setSuspendingClient(null);
                setSuspendReason('');
              }}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white border border-zinc-200 text-xs font-bold uppercase"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busyId === suspendingClient.id_cliente}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-corporativa font-black uppercase tracking-wider"
            >
              Confirmar Suspensión
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-zinc-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-500 uppercase">
              <th className="p-4">Usuario / Contacto</th>
              <th className="p-4">Estado de Cuenta</th>
              <th className="p-4">Seguridad Login</th>
              <th className="p-4">Rol Operativo</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 text-sm">
            {filteredClients.map((c) => {
              const isSelf = Number(c.id_cliente) === Number(currentAdminId);
              const isBusy = busyId === c.id_cliente;
              const hasFailedAttempts =
                Boolean(c.login_bloqueado) || Number(c.intentos_fallidos_login || 0) > 0;

              return (
                <tr key={c.id_cliente} className="hover:bg-zinc-50 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-marca-negro">
                      {c.nombres} {c.apellidos}{' '}
                      {isSelf && (
                        <span className="text-[11px] font-black text-marca-primario">(Tú)</span>
                      )}
                    </p>
                    <p className="text-xs text-marca-gris">
                      {c.correo} · Doc. {c.documento}
                    </p>
                  </td>

                  <td className="p-4">
                    {c.activo ? (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        Activa
                      </span>
                    ) : (
                      <div className="space-y-1">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
                          Suspendida
                        </span>
                        {c.motivo_suspension && (
                          <p className="text-[11px] text-red-700 max-w-xs">
                            {c.motivo_suspension}
                          </p>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="p-4">
                    {c.login_bloqueado ? (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                        Bloqueado ({c.intentos_fallidos_login} fallos)
                      </span>
                    ) : Number(c.intentos_fallidos_login || 0) > 0 ? (
                      <span className="text-xs font-semibold text-amber-700">
                        {c.intentos_fallidos_login} intentos fallidos
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-700 font-medium">Normal (0 fallos)</span>
                    )}
                  </td>

                  <td className="p-4">
                    <label htmlFor={`role-select-${c.id_cliente}`} className="sr-only">
                      Rol de {c.correo}
                    </label>
                    <select
                      id={`role-select-${c.id_cliente}`}
                      disabled={isSelf || isBusy}
                      value={c.rol}
                      onChange={(e) => handleRoleChange(c, e.target.value)}
                      className="min-h-[48px] px-3 py-2 rounded-xl border border-zinc-300 bg-white text-xs font-corporativa font-bold uppercase text-marca-negro disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-marca-primario"
                    >
                      <option value="cliente">cliente</option>
                      <option value="despachador">despachador</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>

                  <td className="p-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      {hasFailedAttempts && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUnlockLogin(c)}
                          className="min-h-[48px] px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-corporativa font-black uppercase"
                        >
                          Desbloquear Login
                        </button>
                      )}

                      {!isSelf &&
                        (c.activo ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setSuspendingClient(c);
                              setSuspendReason('');
                            }}
                            className="min-h-[48px] px-3.5 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-corporativa font-bold"
                          >
                            Suspender
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReactivate(c)}
                            className="min-h-[48px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-corporativa font-black uppercase"
                          >
                            Reactivar
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Suscriptores Newsletter */}
      <div className="bg-white rounded-3xl border border-zinc-200 p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-corporativa font-black text-marca-negro">
          Suscriptores del Newsletter ({subscribers.length})
        </h3>
        {subscribers.length === 0 ? (
          <p className="text-xs text-marca-gris">Aún no hay correos suscritos al boletín.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {subscribers.map((s) => (
              <span
                key={s.id_suscriptor || s.correo}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  s.activo
                    ? 'bg-marca-crema/60 border-zinc-200 text-marca-negro'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-400 line-through'
                }`}
              >
                {s.correo}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminUsersTab;
