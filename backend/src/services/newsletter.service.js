const newsletterModel = require('../models/newsletter.model');
const { AppError } = require('../middlewares/error.middleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serializeSuscriptor(row) {
  if (!row) return null;
  return {
    id_suscriptor: Number(row.id_suscriptor),
    correo: row.correo,
    activo: Boolean(row.activo),
    fecha_suscripcion: row.fecha_suscripcion,
  };
}

const newsletterService = {
  async subscribe(payload = {}) {
    const correo = String(payload.correo || '').trim().toLowerCase();
    if (!correo || !EMAIL_REGEX.test(correo) || correo.length > 150) {
      throw new AppError('Ingresa un correo electrónico válido para suscribirte.', 400);
    }

    const existing = await newsletterModel.findByCorreo(correo);
    if (existing) {
      if (Boolean(existing.activo)) {
        return {
          created: false,
          message: 'Este correo ya se encuentra suscrito a nuestras novedades.',
          suscriptor: serializeSuscriptor(existing),
        };
      }

      await newsletterModel.updateActivoByCorreo(correo, true);
      const reactivated = await newsletterModel.findByCorreo(correo);
      return {
        created: false,
        message: 'Suscripción reactivada exitosamente.',
        suscriptor: serializeSuscriptor(reactivated),
      };
    }

    await newsletterModel.create(correo);
    const created = await newsletterModel.findByCorreo(correo);
    return {
      created: true,
      message: 'Suscripción al newsletter registrada exitosamente.',
      suscriptor: serializeSuscriptor(created),
    };
  },

  async unsubscribe(payload = {}) {
    const correo = String(payload.correo || '').trim().toLowerCase();
    if (!correo || !EMAIL_REGEX.test(correo)) {
      throw new AppError('Ingresa un correo electrónico válido.', 400);
    }

    const existing = await newsletterModel.findByCorreo(correo);
    if (!existing) {
      throw new AppError('El correo especificado no se encuentra suscrito.', 404);
    }

    await newsletterModel.updateActivoByCorreo(correo, false);
    const updated = await newsletterModel.findByCorreo(correo);
    return serializeSuscriptor(updated);
  },

  async listAll() {
    const rows = await newsletterModel.findAll();
    return rows.map(serializeSuscriptor);
  },
};

module.exports = newsletterService;
