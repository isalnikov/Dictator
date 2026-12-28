// ES: translations of events group core.
export default {
  ev_eco_finance_minister: {
    title: 'El ministro de Economía se fue por pan',
    text: 'El ministro de Economía desapareció junto con la carpeta del presupuesto. Su portavoz asegura que es una misión oficial bien planificada. En la carpeta, según se dice, iba entera la caja del Estado.',
    options: [
      {
        label: 'Ordenar una auditoría',
        hint: 'Caro, pero honesto',
        result: 'Los auditores encontraron al ministro en un balneario. Afirma que estudiaba el mercado del pan por dentro.',
        delayed: ['La auditoría recuperó parte de lo robado: la corrupción en la administración bajó de forma notable.'],
      },
      {
        label: 'Decir que está de vacaciones',
        hint: 'Silencio y ahorro',
        result: 'La prensa escribe: «El ministro descansa». El pueblo ríe. El ministro, dicen, también ríe — en algún lugar de las islas.',
      },
      {
        label: 'Nombrar ministra a su esposa',
        hint: 'Valores familiares',
        result: 'La esposa del ministro se adaptó en un solo día. El presupuesto vuelve a estar en manos familiares de confianza.',
      },
    ],
  },
  ev_pol_generals_parade: {
    title: 'Los generales quieren un desfile',
    text: 'El mando militar exige un desfile monumental. Los generales insinúan: el ejército necesita satisfacción moral. Y tanques nuevos. Sobre todo tanques.',
    options: [
      {
        label: 'Organizar el desfile',
        hint: 'Ejército contento, hacienda llorando',
        result: 'El desfile fue brillante. Los tanques marchaban rectos, los generales sonreían. La factura del combustible llegó después.',
      },
      {
        label: 'Conformarse con el paso de cadetes',
        hint: 'Económico',
        result: 'Los cadetes desfilearon con energía. Los generales lo tomaron como un insulto personal.',
      },
      {
        label: 'Que lo paguen los oligarcas',
        hint: 'Dinero ajeno',
        result: 'Los oligarcas pagaron el desfile y consiguieron sitio en la primera fila. Y, parece, un par de encargos militares.',
      },
    ],
  },
  ev_int_imf_loan: {
    title: 'El FMI ofrece un préstamo',
    text: 'El Fondo Monetario Internacional está dispuesto a prestar en condiciones «moderadas»: recortar gastos, subir tarifas y sonreír a la cámara. Sobre todo lo de la sonrisa.',
    options: [
      {
        label: 'Aceptar el préstamo',
        hint: 'Dinero ahora, descontento después',
        result: 'El dinero llegó a la cuenta. Al día siguiente llegaron también las recomendaciones.',
        delayed: ['El pago del préstamo del FMI golpeó al presupuesto y a los nervios de los votantes.'],
      },
      {
        label: 'Rechazarlo con orgullo',
        hint: 'La soberanía vale más',
        result: 'Usted rechazó con elegancia. El Fondo se ofendió y ya prepara un informe «Sobre la miopía de Ritimbania».',
      },
    ],
  },
  ev_abs_donut_cult: {
    title: 'En la capital prohibieron las donas',
    text: 'El concejo municipal declaró las donas un «producto ideológicamente dudoso». El pueblo lo tomó como un insulto personal y salió a la plaza con carteles: «¡Devuelvan el glaseado!».',
    options: [
      {
        label: 'Permitir las donas',
        hint: 'El pueblo está eufórico',
        result: 'La plaza celebra. Las panaderías trabajan en tres turnos. Los dietólogos del país declararon duelo oficial.',
      },
      {
        label: 'Mantener la prohibición',
        hint: 'De principio, pero impopular',
        result: 'El concejo le agradece su firmeza. El pueblo pasó a los pasteles y al odio silencioso.',
      },
      {
        label: 'Sustituir las donas por pelmeni',
        hint: 'Un compromiso con consecuencias',
        result: 'Jugada maestra: el grupo de presión de las pelmenederías ya calcula sus futuros beneficios.',
        delayed: ['La fiebre del pelmeni invadió el país: colas, recetas, turistas.'],
      },
    ],
  },
  dm_army_budget: {
    title: 'El ejército exige una subida',
    text: 'Los generales llegaron con una carpeta: «El mantenimiento del personal va por detrás de la inflación». En la carpeta, aparte de las cifras, había una foto de un blindado nuevo. No para ellos, por supuesto.',
    options: [
      {
        label: 'Aprobar los fondos',
        hint: 'Ejército contento, hacienda no',
        result: 'La paga mejoró. Por primera vez en un mes, los generales lo miran a usted como a una persona.',
      },
      {
        label: 'Rechazar',
        hint: 'El ejército se ofenderá',
        result: 'Los generales se marcharon en silencio. Ese silencio aún le hará factura.',
        delayed: ['Unidades del ejército sabotean órdenes: el descontento de los oficiales salió a la superficie.'],
      },
      {
        label: 'Dar la subida, pero en armas',
        hint: 'Trueque en clave de general',
        result: 'Se entregó al ejército un lote de blindados nacionales. Según los papeles, son de oro macizo.',
      },
    ],
  },
  ev_per_trump_nobel_call: {
    title: 'Una llamada del comité Nobel',
    text: 'Llamaron desde Oslo. Dicen que «aún lo están considerando», pero ya prepararon una lista con dos nombres. El segundo no lo alcanzó a escuchar bien: parece que decía «paz en la Tierra».',
    options: [
      {
        label: 'Organizar una cumbre de paz',
        hint: 'Caro, pero reputación',
        result: 'En la cumbre logró reconciliar dos países. Las cámaras captaron el histórico apretón de manos. Y su sonrisa.',
      },
      {
        label: 'Escribirles por redes sociales',
        hint: 'Un Nobel por un tuit',
        result: 'La publicación consiguió un millón de «me gusta». En Oslo no le respondieron. De momento.',
      },
      {
        label: 'Todo es complot de los enemigos',
        hint: 'Nunca te rindas',
        result: 'Acusó al comité Nobel de sesgo. Sus seguidores están encantados. Oslo guarda silencio.',
      },
    ],
  },
};
