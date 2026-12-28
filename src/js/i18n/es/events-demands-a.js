// ES: translations of events group demands-a.
export default {
  // ===================== EJERCITO =====================
  dm_army_super_rocket: {
    title: 'Los generales exigen la «Ritimba-3000»',
    text: 'El estado mayor exige financiar con urgencia la maravilla «Ritimba-3000». Según los documentos, vuela a cualquier parte y aterriza justo donde hace falta. En el presupuesto figura una partida aparte: «campo de pruebas en el complejo turístico».',
    options: [
      {
        label: 'Asignar los fondos',
        hint: 'El Ejército creerá en el milagro; la Hacienda, no',
        result: 'El cohete recibió financiación, los generales un premio y el balneario, una valla nueva. Prometen inaugurar el campo de pruebas para el aniversario.',
        delayed: ['La «Ritimba-3000» despegó, dio una vuelta y cayó en el huerto del jefe de diseño. Los culpables ya han sido nombrados.'],
      },
      {
        label: 'Denegar la financiación',
        hint: 'Los generales se ofenderán, pero al menos será honesto',
        result: 'Llamaste al proyecto «un juguete caro». Los generales recordaron que el Ejército también es un juguete, solo que más grande y más resentido.',
        delayed: ['Los generales pasaron del enfado a la venganza silenciosa: se cancelan maniobras y en los cócteles suena cada vez más el brindis «por un puño fuerte».'],
      },
      {
        label: 'Recortar el presupuesto a la mitad',
        hint: 'Cohete más pequeño, mismo orgullo',
        result: 'Los generales aceptaron un cohete a escala reducida. El contrato fue a parar al hermano del jefe de diseño, así que el ahorro se evaporó en «mejoras del proyecto».',
        delayed: ['La «Ritimba-3000» aligerada voló recta, sorprendentemente bien. Los vecinos compraron la patente y, por primera vez, el presupuesto rentabilizó algo para el Ejército.'],
      },
    ],
  },
  dm_army_general_government: {
    title: 'Un general pide un sillón en el Gobierno',
    text: 'Un general de campaña exige crear el cargo de vice primer ministro de Defensa y Preparación. Asegura que el Ejército necesita «representación directa en el gabinete» y no solo en los polígonos de tiro y en el presupuesto.',
    options: [
      {
        label: 'Nombrar al general vice primer ministro',
        hint: 'El Ejército en el gabinete; el gabinete, en tensión',
        result: 'El general ocupó su sillón y lo primero que pidió fue ampliar el gabinete para que quepa un mural. Los burócratas ahora pasean rígidos como palos y rinden cuentas en clave militar.',
      },
      {
        label: 'Rechazar: el Ejército, fuera de política',
        hint: 'Correcto y arriesgado',
        result: 'Les recordaste que el Ejército debe dedicarse a la defensa, no al gabinete. El general asintió y por las noches empezó a contar a los periodistas la historia de los «estrategas tan infravalorados».',
      },
      {
        label: 'Mandarlo de embajador a Ukhlandia',
        hint: 'Exilio honroso con pasaporte diplomático',
        result: 'El general consiguió pasaporte diplomático, un palacio para recepciones y mucho aburrimiento. El Ejército está eufórico: su hombre ahora tiene el mando a distancia de Ukhlandia en la mano.',
      },
    ],
  },
  dm_army_dry_rations: {
    title: 'El Ejército exige raciones sin licitación',
    text: 'El estado mayor exige adjudicar el suministro de raciones a la empresa «Bogatyr-Catering» sin licitación. El menú incluye arroz, guiso en conserva y «otras útiles conexiones». La abogada de la empresa, para sorpresa de nadie, es la esposa de un logístico del estado mayor.',
    options: [
      {
        label: 'Firmar el contrato',
        hint: 'Soldados llenos, parientes contentos',
        result: 'La empresa empezó a suministrar. El guiso resultó sabroso, pero, a juzgar por la factura, se compró a precio de caviar negro.',
      },
      {
        label: 'Convocar una licitación abierta',
        hint: 'Toma más tiempo, deja la conciencia más limpia',
        result: 'Ganó una empresa de un lugar que nadie conoce, de Tmutaracán. Los logísticos están furiosos, pero las facturas salieron sorprendentemente limpias.',
      },
      {
        label: 'Licitación con «tarea extra»',
        hint: 'La empresa de un conocido, pero con descuento',
        result: '«Bogatyr-Catering» aceptó un 20 % de descuento y añadió un caramelo a la ración. El hijo del logístico lo llamó «responsabilidad social empresarial».',
      },
    ],
  },
  dm_army_resort_base: {
    title: 'Los generales han puesto la mirada en un balneario para la base',
    text: 'Los militares exigen construir una base de la flota justo en la costa donde está el mejor balneario de la república. Lo explican así: al soldado le sienta bien el aire marino, y a la flota le hacen falta una playa cálida y un bar a cubiertas.',
    options: [
      {
        label: 'Ceder el balneario a la base',
        hint: 'Ejército junto al mar, turistas en shock',
        result: 'Cercaron el balneario con vallas llenas de anclas. Los veraneantes se mudaron a un hostal junto al campo de tiro, y los generales a una suite con vistas a las maniobras.',
      },
      {
        label: 'Dejar el balneario a la gente',
        hint: 'Los balnearios no son cuarteles',
        result: 'El balneario volvió a su actividad normal. Los generales dicen que «no entiendes el valor estratégico del aire marino» y siguen yendo de vacaciones allí con sus entradas oficiales.',
      },
      {
        label: 'Construir la base al lado del balneario',
        hint: 'Vecindad con campo de tiro',
        result: 'La base quedó encajada entre la playa y la cocina del balneario. Ahora los veraneantes despiertan al son de la corneta, pero pagan el doble por «el decorado exclusivo».',
      },
    ],
  },
  dm_army_drones: {
    title: 'Los oficiales jóvenes exigen drones',
    text: 'El consejo de oficiales jóvenes pide sustituir a parte de los reclutas por drones y radares «inteligentes». Los generales mayores sospechan que un dron no sabe presentarse firmón ni llevar vendas de marcha.',
    options: [
      {
        label: 'Comprar drones y radares',
        hint: 'Tecnológico, caro, novedoso',
        result: 'El Ejército recibió un lote de cuadricópteros. Los generales ya aprenden a usar los mandos: dos terminaron el curso y exigen un dron con asiento de cuero.',
        delayed: ['Los drones se adaptaron, pero no hay nadie que los mantenga: en el Ejército no hay ni un programador. Los generales piden que les envíen estudiantes.'],
      },
      {
        label: 'Dejar todo según el reglamento',
        hint: 'Las vendas son más fiables',
        result: 'Ganó el reglamento. Los oficiales jóvenes escribieron una carta colectiva donde la palabra «obsoleto» aparece catorce veces y «dimisión», dos.',
      },
      {
        label: 'Fabricar drones nacionales',
        hint: 'Baratos, pero no todos vuelan',
        result: 'El primer lote de drones se ensambló con lavavajillas y patriotismo. La mitad vuela; el resto posa orgulloso en la exposición de logros.',
        delayed: ['Un dron nacional echó humo en el escaparate de «Logros de Ritimbania»: sin víctimas, pero con deshonra en directo.'],
      },
    ],
  },
  dm_army_leave_cancel: {
    title: 'Los generales exigen cancelar las vacaciones',
    text: 'El estado mayor exige cancelar las vacaciones de verano de los oficiales y hacer «maniobras sorpresa» todo el verano. La sorpresa es tan grande que la anunciaron con antelación, e incluso reservaron el complejo turístico del propio estado mayor.',
    options: [
      {
        label: 'Cancelar las vacaciones',
        hint: 'Ejército en forma, familias de luto',
        result: 'Los oficiales volvieron de golpe de sus descansos y ahora aprenden a hacer la guerra en la playa. Las familias mandan saludos y facturas de billetes.',
      },
      {
        label: 'Mantener las vacaciones',
        hint: 'Las familias también son retaguardia',
        result: 'Firmaste la orden: «Las vacaciones son sagradas». Los generales suspiraron y se fueron de vacaciones los primeros, para «dar ejemplo al personal».',
      },
      {
        label: 'Reducir las vacaciones a dos semanas',
        hint: 'Compromiso a cambio de prima de combate',
        result: 'Los oficiales descansarán dos semanas en vez de tres, pero cobrarán una prima «de combate» por las horas extra. Las familias discuten si conviene más el descanso o la prima.',
      },
    ],
  },

  // ===================== OLIGARCAS =====================
  dm_olig_tax_holidays: {
    title: 'Los oligarcas piden vacaciones fiscales',
    text: 'El consejo de la gran empresa pide unas «vacaciones fiscales» de tres años. Según los oligarcas, es la única forma de salvar la economía; naturalmente, la suya propia y librarlos de los impuestos.',
    options: [
      {
        label: 'Declarar las vacaciones fiscales',
        hint: 'El negocio respira, la Hacienda se ahoga',
        result: 'Los oligarcas dieron gracias con sinceridad y al día siguiente inauguraron una fábrica nueva. La verdad: en papel. Las fábricas de verdad no tienen prisa en aparecer.',
      },
      {
        label: 'Rechazar: los impuestos son la base del Estado',
        hint: 'La Hacienda contenta, los oligarcas, no tanto',
        result: 'Los oligarcas te llamaron «hombre sin pensamiento estratégico» e insinuaron que sus abogados ya estudian la palabra «reubicación».',
      },
      {
        label: 'Vacaciones solo para quien construye',
        hint: 'Exención a cambio de un jardín de infancia',
        result: 'La exención fue para las empresas que construyeron un jardín de infancia. La verdad: ambos jardines resultaron ser extensiones de mansiones de lujo, aunque con columpios.',
      },
    ],
  },
  dm_olig_bridge_concession: {
    title: 'Un oligarca exige la concesión del puente',
    text: 'El dueño de «Ritimba-PuenteConstrucción» exige la concesión del nuevo puente sobre el río Ritimba. El proyecto ya está listo: puente bonito, ancho y, si crees al presupuesto, dorado. Al otro lado del río, por ahora, solo hay su chalet.',
    options: [
      {
        label: 'Otorgar la concesión',
        hint: 'El puente habrá, pero ¿a costa de quién?',
        result: 'La obra empezó con la colocación de la primera piedra y el primer banquete. Prometen terminar el puente para las elecciones; el banquete, ya el martes.',
        delayed: ['Terminaron el puente hasta medio río. El oligarca lo explica: la otra mitad es «zona de responsabilidad del Estado».'],
      },
      {
        label: 'Rechazar al concesionario',
        hint: 'Que lo construya con su dinero',
        result: 'Le propusiste al hombre de negocios construir el puente con su propio dinero. Se sorprendió con tanta sinceridad que hasta dejó de mencionarte en sus charlas sobre «la imprevisibilidad del poder».',
      },
      {
        label: 'Puente con su dinero, pero de peaje',
        hint: 'Que paguen los conductores',
        result: 'El oligarca construirá el puente y luego cobrará peaje. En cambio, prometió solemnemente que será gratis los tres primeros meses: para su propio coche.',
        delayed: ['El puente de peaje abrió. La tarifa resultó «de mercado» y el paso gratis hacia el chalet del oligarca, «una ayuda social».'],
      },
    ],
  },
  dm_olig_capital_amnesty: {
    title: 'Los oligarcas piden una amnistía de capitales',
    text: 'La gran empresa pide declarar la amnistía para el dinero que se marchó al extranjero sin permiso. Los oligarcas aseguran que los capitales están a punto de volver a la patria: solo hay que hacerles «una oferta atractiva» y no hacer preguntas.',
    options: [
      {
        label: 'Declarar la amnistía',
        hint: 'El dinero volverá; las preguntas, no',
        result: 'Una parte de los capitales volvió a la Hacienda. El resto, según el hombre de negocios, «se quedó retenido en la aduana de las emociones».',
      },
      {
        label: 'Rechazar: que expliquen de dónde viene',
        hint: 'Honesto y sin dinero',
        result: 'Dijiste que la amnistía es solo para delincuentes y que los empresarios de aquí son «personas respetables que lo explicarán todo por su cuenta». Nadie explicó nada.',
      },
      {
        label: 'Amnistía a cambio de aportación para el Año Nuevo',
        hint: 'Voluntariamente obligatorio',
        result: 'Los oligarcas devolvieron parte del dinero y recibieron una placa de «Mecenas del Año». La aportación fue «voluntaria» y su importe, «una coincidencia casual».',
      },
    ],
  },
  dm_olig_no_inspections: {
    title: 'Los oligarcas exigen cancelar las inspecciones',
    text: 'La empresa pide suspender las inspecciones a las empresas. «Los inspectores estorban para trabajar», dice el consejo de oligarcas, que justo esta semana tiene prevista una reunión con el comité anticorrupción.',
    options: [
      {
        label: 'Suspender las inspecciones',
        hint: 'Negocio libre, corrupción contenta',
        result: 'Inspecciones canceladas por tres años. Los empresarios respiraron tranquilos y los inspectores pasaron al teletrabajo: inspeccionan por teléfono, preguntando cada uno cuánto ofrece.',
        delayed: ['Los inspectores, sin trabajo, se convirtieron en «consultores» de los mismos oligarcas. La corrupción floreció con todo color.'],
      },
      {
        label: 'Inspeccionar como antes',
        hint: 'El control, ante todo',
        result: 'Las inspecciones continúan. Lo primero que hicieron los inspectores fue irrumpir en la empresa cuyo presidente había gritado más fuerte contra la «intolerable presión».',
      },
      {
        label: 'Inspecciones con cita de un mes antes',
        hint: 'Avisar a los honestos',
        result: 'Ahora se inspeccionará estrictamente con cita previa. Los inspectores aprendieron a llamar antes y la empresa, a hacer limpieza de papeles.',
        delayed: ['Los periodistas descubrieron que con un mes de aviso no solo desaparece el polvo: desaparece la mitad de los informes.'],
      },
    ],
  },
  dm_olig_stadium_sale: {
    title: 'Los oligarcas quieren comprar el estadio',
    text: 'Un grupo de oligarcas pide vender el estadio nacional «Pantano-Arena» a precio simbólico. Los empresarios prometen conservar el nombre, los colores y las tradiciones y, «en la medida de lo posible», el campo de fútbol.',
    options: [
      {
        label: 'Vender el estadio a precio de ganga',
        hint: 'La Hacienda se llena, los hinchas aúllan',
        result: 'El trato se cerró en una sola noche. En el estadio ya construyen «un centro multifuncional con boutiques y, quizá, una grada».',
      },
      {
        label: 'Dejar el estadio al Estado',
        hint: 'La gente dará las gracias',
        result: 'El estadio quedó en propiedad estatal y, como corresponde, pide una reparación urgente. Los oligarcas insinúan: «Qué mal, se va a derrumbar».',
      },
      {
        label: 'Vender a plazos con condiciones',
        hint: 'Plazos hasta 2040',
        result: 'Los oligarcas comprarán el estadio a plazos hasta 2040 y se comprometen a dar entradas gratis a los niños. Sí, pero solo para partidos de segunda división.',
      },
    ],
  },
  dm_olig_bank_bailout: {
    title: 'Los oligarcas exigen rescatar su banco',
    text: 'El dueño del banco «Ritimba-Crédito» exige garantías estatales para sus préstamos. Dice que el banco es sólido; simplemente todos los depositantes se han puesto nerviosos y por la mañana hacen cola con maletas.',
    options: [
      {
        label: 'Dar garantías estatales',
        hint: 'Banco salvado, Hacienda empeñada',
        result: 'El Estado garantizó los depósitos. La cola ante el banco se disolvió, y ahora los depositantes te llaman cariñosamente «padre de la economía ritimbana».',
      },
      {
        label: 'Que asuma las consecuencias él mismo',
        hint: 'El mercado ya lo juzgará',
        result: 'Te negaste a pagar los riesgos ajenos. Los depositantes culparon al oligarca, el oligarca te culpó a ti, y el pueblo aplaudió a los dos por turnos.',
      },
      {
        label: 'Nacionalizar el banco',
        hint: 'Activo barato, deudas caras',
        result: 'El Estado se quedó el banco «a cuenta de daños y perjuicios». Junto con él vinieron las deudas, la oficina en el centro y la costumbre de la directiva de volar en clase business.',
      },
    ],
  },

  // ===================== SERVICIOS SECRETOS =====================
  dm_serv_total_surveillance: {
    title: 'Los servicios secretos quieren oír a todos',
    text: 'Los servicios secretos exigen acceso a la correspondencia, las llamadas y los pensamientos de cada habitante de la república. «Es exclusivamente para la seguridad», asegura el director del organismo, y añade, por si acaso, que a ti también te vigilarán.',
    options: [
      {
        label: 'Permitir la escucha total',
        hint: 'Silencio en las ondas, miedo en los corazones',
        result: 'Ahora se graban todas las conversaciones del país. El pueblo pasó a susurros y guiños, y los servicios secretos se quejan de horas extra: ya no hay nada que escuchar.',
        delayed: ['La escucha dio un resultado inesperado: los principales conspiradores del país resultaron ser tus propios ministros. Los servicios secretos piden instrucciones.'],
      },
      {
        label: 'Rechazar: la vida privada es sagrada',
        hint: 'La libertad vale más que la tranquilidad',
        result: 'Defendiste la correspondencia de los ciudadanos. El director asintió con cortesía y dijo que ahora los servicios secretos solo tendrían que escuchar las quejas de la población; es decir, muchas más.',
      },
      {
        label: 'Escuchar solo a los burócratas',
        hint: 'Compromiso útil para el servicio',
        result: 'La escucha se limitó a los muros de los ministerios. Los burócratas queman sus móviles, y los servicios secretos están contentos por primera vez en un año: la mitad de las tramas de corrupción se descubrieron por SMS.',
        delayed: ['Los burócratas idearon hablar solo cara a cara, en el baño turco. Los servicios secretos piden instalar allí «micrófonos tácticos».'],
      },
    ],
  },
  dm_serv_marble_center: {
    title: 'Los servicios secretos exigen un centro de mármol',
    text: 'El organismo pide construir el «Centro de Análisis Estratégico» con vestíbulo de mármol, jardín de invierno y ascensor propio para los archivos. Según la evaluación del organismo, sin eso el país está completamente desprotegido ante el futuro.',
    options: [
      {
        label: 'Construir el centro',
        hint: 'El mármol salvará a la patria',
        result: 'El centro se inauguró con cinta y cóctel. Los analistas se mudaron al vestíbulo de mármol y al mes sacaron una conclusión: al país le hace falta otro centro.',
      },
      {
        label: 'Rechazar: que trabajen en el edificio viejo',
        hint: 'La modestia adorna al espionaje',
        result: 'Les recordaste que el espionaje debe pasar desapercibido. Los empleados se ofendieron y, de venganza, pintaron el pasillo de camuflaje: ahora es imposible de encontrar.',
      },
      {
        label: 'Ceder al organismo el viejo balneario',
        hint: 'Complejo turístico para un espía',
        result: 'El organismo recibió el balneario con piscina, y la Hacienda pagó la «reforma» con revestimiento de mármol. Los analistas estudian el futuro nadando con bañadores que llevan el escudo en la espalda.',
      },
    ],
  },
  dm_serv_foreign_agents: {
    title: 'Los servicios secretos exigen un registro de «agentes»',
    text: 'Los servicios secretos exigen crear un registro de «agentes extranjeros» e incluir a todos los que reciben dinero del extranjero, sonríen de forma sospechosa ante las cámaras o se escriben con parientes en Ukhlandia.',
    options: [
      {
        label: 'Crear el registro',
        hint: 'La vigilancia, ante todo',
        result: 'Cayeron en el registro un café con bollos ukhlandeses, un coro infantil y un abuelo que cobra la pensión del país vecino. Los servicios secretos prometen «actualizar la lista antes de fin de trimestre».',
      },
      {
        label: 'Rechazar: esto es una locura',
        hint: 'Libertad de expresión y todo eso',
        result: 'Rechazaste la idea llamándola «cacería de abuelitas». Los medios celebran, y el director del organismo ya prepara una segunda versión de la lista, «teniendo en cuenta sus observaciones».',
      },
      {
        label: 'Registro solo para burócratas y medios',
        hint: 'Compromiso honesto y ambicioso',
        result: 'En el registro entrarán burócratas y periodistas con cuentas en el extranjero, debidamente comprobados. Ambas categorías están encantadas con la idea, sobre todo los que no tienen cuentas.',
      },
    ],
  },
  dm_serv_staff_expansion: {
    title: 'Los servicios secretos exigen ampliar la plantilla',
    text: 'Los servicios secretos exigen aumentar la plantilla en un tercio. La justificación reza: «El país se ha hinchado de amenazas», y el anexo incluye 40 departamentos nuevos, entre ellos un departamento de control de departamentos y otro de control del propio departamento de control.',
    options: [
      {
        label: 'Ampliar la plantilla',
        hint: 'Más sillones, más asuntos',
        result: 'La plantilla creció un tercio. Para la fiesta de la nueva sede encargaron muebles a medida: sillones sin sillas, pero con temperatura regulada.',
      },
      {
        label: 'Rechazar la ampliación',
        hint: 'Con los que hay basta',
        result: 'Consejaste al organismo «trabajar de forma más eficaz». El director prometió pasar a todos a régimen de refuerzo, empezando por la pausa de la comida.',
      },
      {
        label: 'Contratar becarios en lugar de oficiales',
        hint: 'Más barato, pero más verdes',
        result: 'El organismo contrató becarios del instituto. Ahora la vigilancia exterior la hacen estudiantes de segundo curso, y el pago se liquida con una buena nota en el expediente.',
      },
    ],
  },
  dm_serv_ritimnet: {
    title: 'Los servicios secretos exigen su propio internet',
    text: 'Los servicios secretos exigen crear un internet ritimbano soberano: «Ritimnet». Habrá exactamente lo mismo que en el normal, solo más lento, más caro y con registro obligatorio en el organismo. En cambio, el enemigo no pasará.',
    options: [
      {
        label: 'Lanzar el «Ritimnet»',
        hint: 'Soberano, pero solitario',
        result: 'En el «Ritimnet» abrieron tres sitios: el portal de servicios públicos, la web del organismo y un foro donde aplauden a ambos. Las quejas por la velocidad solo las ve el organismo.',
        delayed: ['Los socios extranjeros no pudieron entrar en la web del ministerio y concluyeron que Ritimbania había desaparecido. Las negociaciones comerciales se hicieron sin ti.'],
      },
      {
        label: 'Dejar el internet de siempre',
        hint: 'Que el enemigo también espere',
        result: 'Dijiste que internet es como el aire y no tiene sentido sustituirlo por una falsificación. Los servicios secretos guardaron rencor y ahora te llaman «agente de la red mundial».',
        delayed: ['De venganza, los servicios secretos empezaron a «revisar» los cibercafés por prevención. La pequeña empresa se queja; el organismo informa sobre su vigilancia.'],
      },
      {
        label: 'Hacer el «Ritimnet» para los burócratas',
        hint: 'Los funcionarios valorarán la calma',
        result: 'A los funcionarios les entregaron «Ritimnet» con correo y un único sitio permitido: la bolsa de empleo. Trabajar se volvió insoportablemente aburrido, pero al menos seguro.',
      },
    ],
  },
  dm_serv_lie_detector: {
    title: 'Los servicios secretos piden un polígrafo para los ministros',
    text: 'Los servicios secretos exigen pasar el polígrafo a todos los ministros. «¿Incluido el presidente?» preguntó alguien de la sala. El director respondió que era «una cuestión técnica» y que el aparato «ya está calibrado para las respuestas convenientes».',
    options: [
      {
        label: 'Pasar el polígrafo a todos',
        hint: 'La verdad es cuestión de calibración',
        result: 'Los ministros se sentaron en el polígrafo y confesaron unánimemente que «lo entienden todo y están trabajando en ello». El aparato mostró que creen sinceramente en sus propios informes.',
      },
      {
        label: 'Prohibir la entrada del aparato al despacho',
        hint: 'Los ministros también son personas',
        result: 'Prohibiste someter a los ministros a «aparatos de origen desconocido». Los burócratas respiraron tranquilos y el director te anotó en la lista de personas con «pulso sospechosamente regular».',
      },
      {
        label: 'Revisar solo a los ministros nuevos',
        hint: 'Que mientan en la entrada',
        result: 'Los ministros nuevos pasarán el polígrafo al ser nombrados. Los antiguos tomaron el compromiso como un reconocimiento de méritos y ahora elogian el aparato con excesivo entusiasmo.',
      },
    ],
  },

  // ===================== BUROCRACIA =====================
  dm_bur_salary_indexation: {
    title: 'Los burócratas exigen actualización salarial',
    text: 'La asociación de funcionarios exige subir los sueldos un 15 % «debido al aumento de la carga burocrática». La nota explicativa de la petición ocupa 47 páginas, y eso es solo el índice.',
    options: [
      {
        label: 'Actualizar los sueldos',
        hint: 'Aparato contento, Hacienda flaca',
        result: 'Los sueldos de los burócratas subieron un 15 %. Los funcionarios pidieron hipotecas al instante, y recursos humanos contrató a un empleado extra para el papeleo.',
        delayed: ['La subida arrastró los precios de todo lo que vende el Estado. La Hacienda pide dinero otra vez, y los burócratas, una nueva subida.'],
      },
      {
        label: 'Rechazar: que vivan con dignidad',
        hint: 'Hacienda intacta, aparato ofendido',
        result: 'Les propusiste a los burócratas actualizar «el sentido del deber». El aparato se ofendió e instauró el «Día del Silencio Educado»: a cualquier solicitud se responde ahora con una sonrisa y el formulario n.º 12.',
        delayed: ['El «formulario n.º 12» resultó ser una solicitud para pedir la solicitud. Las colas en el ayuntamiento se extendieron por toda la manzana, y los decretos se quedan atascados en nuevos formularios.'],
      },
      {
        label: 'Actualización solo vía primas',
        hint: 'Pagamos por logros que no existen',
        result: 'Los burócratas recibirán un extra en forma de primas «por altos indicadores». Los indicadores, según los informes, son tan altos que no se pueden verificar.',
      },
    ],
  },
  dm_bur_paper_certificates: {
    title: 'Los burócratas exigen volver a las colas de papel',
    text: 'La asociación de burócratas pide suprimir los servicios públicos electrónicos y volver a la clásica cola de papel. «El internet priva al ciudadano de la alegría del trato cara a cara en la ventanilla 7», reza la petición, presentada, naturalmente, en papel.',
    options: [
      {
        label: 'Volver al papeleo',
        hint: 'Las colas son tradición',
        result: 'Desconectaron el portal de servicios «por mantenimiento», que, según la tradición, durará para siempre. Se formaron colas en los centros de trámites y el pueblo descubrió cuánta gente hay en el país.',
      },
      {
        label: 'Mantener los servicios electrónicos',
        hint: 'El progreso no se detiene',
        result: 'Los servicios públicos se quedaron en el móvil. Como protesta, los burócratas empezaron a escribir las respuestas a mano y solo con tinta azul.',
      },
      {
        label: 'Dejar una sola ventanilla de papel',
        hint: 'Nostalgia los sábados',
        result: 'Todos los trámites, online, pero una ventanilla de papel, la n.º 7, quedó «para los amantes de la tradición». En ella trabaja el burócrata más feliz del país: hay cola de escépticos delante.',
      },
    ],
  },
  dm_bur_ministerial_city: {
    title: 'Los burócratas piden una «Ciudad Burocrática»',
    text: 'El ministerio de Desarrollo del Aparato pide construir una «Ciudad Burocrática» independiente: palacio de reuniones, barrio residencial para burócratas y estación de metro propia llamada «Aprobado». Prometen amortizar el proyecto con la «mejora de la eficiencia».',
    options: [
      {
        label: 'Construir la ciudad',
        hint: 'Caro, pero con metro',
        result: 'Las obras se inauguraron con fuegos artificiales y corte de cinta. Los burócratas ya se han repartido los pisos a suerte, y han decidido no excavar por ahora la estación «Aprobado».',
        delayed: ['La obra se paralizó: el presupuesto se duplicó y el barrio residencial resultó ser «residencial de lujo con empadronamiento corporativo».'],
      },
      {
        label: 'Rechazar: que trabajen en la capital',
        hint: 'La capital no es de goma',
        result: 'Dijiste que los burócratas ya lo tienen todo. El aparato suspiró con pena y quitó tu foto del panel de la «Ciudad Burocrática», aunque luego la volvió a colgar, solo que un poco más pequeña.',
      },
      {
        label: 'Reconvertir la vieja imprenta',
        hint: 'Ahorro estilo «antigua fábrica»',
        result: 'El ministerio se instaló en una imprenta antigua. Los empleados llaman «talleres» a los despachos, «reuniones relámpago» a las reuniones y la falta de ventanas, «espacio creativo».',
        delayed: ['La imprenta resultó ser monumento arquitectónico. Ahora cada cambio de sitio de una mesa hay que aprobarlo con el ministerio de cultura y pagar aparte.'],
      },
    ],
  },
  dm_bur_official_day: {
    title: 'Los burócratas exigen el «Día de Gratitud al Aparato»',
    text: 'Los burócratas exigen crear el 1 de diciembre el «Día de Gratitud al Aparato Estatal» y convertirlo en festivo para todos los funcionarios. Aseguran que hace falta para que los ciudadanos puedan dar las gracias de forma consciente a quienes les atienden.',
    options: [
      {
        label: 'Declarar la festividad',
        hint: 'Día libre para el aparato, atascos para el país',
        result: 'El 1 de diciembre los burócratas se fueron a descansar y a banquetear a costa del Estado. Los ciudadanos no pudieron conseguir ni un certificado en tres días y se llenaron de gratitud.',
      },
      {
        label: 'Rechazar la festividad',
        hint: 'Gracias, pero no día libre',
        result: 'Dijiste que en este Estado la gratitud no se expresa con un día libre, sino con la declaración de la renta. Los burócratas suspiraron y volvieron al trabajo, puntualitos a las 9:03.',
      },
      {
        label: 'Declarar el «Día de Puertas Abiertas»',
        hint: 'Se cancela el día libre, se abren las puertas',
        result: 'En vez de día libre, los burócratas trabajarán el 1 de diciembre en dos turnos y sonreirán a los ciudadanos según instrucciones. La sonrisa salió tan rara que fue a portada de revista.',
      },
    ],
  },
  dm_bur_census: {
    title: 'Los burócratas exigen un censo «como Dios manda»',
    text: 'El organismo de estadística exige hacer el censo con una metodología especial: contar a cada habitante dos veces y redondear los resultados hacia arriba. «Así se hace en los países civilizados —afirma el organismo—, y las subvenciones serán mayores».',
    options: [
      {
        label: 'Censo con redondeo',
        hint: 'Más población que gente',
        result: 'El censo mostró que en Ritimbania viven cinco millones de personas más de las reales. El organismo ya pidió la subvención por los «nuevos ciudadanos», y los habitantes se extrañan de ser tantos.',
      },
      {
        label: 'Censo honesto',
        hint: 'Aburrido, pero verdadero',
        result: 'El censo honesto llevó tres meses y mostró una población menor de lo pensado. El organismo llamó al resultado «error técnico» y exigió una verificación adicional, con pago aparte.',
      },
      {
        label: 'Redondear, pero sin inventar',
        hint: 'Margen de error dentro de lo decente',
        result: 'Se permitió redondear hacia arriba, pero no más de un 3 %. Los burócratas lo llaman «patriotismo estadístico» y los observadores extranjeros, «enfoque creativo».',
      },
    ],
  },
  dm_bur_approval_flow: {
    title: 'Los burócratas exigen aprobar cada decreto',
    text: 'La burocracia exige que todo decreto presidencial pase por 14 instancias. «Treinta días es el plazo mínimo para una decisión ponderada», insiste el aparato, que ya ha preparado el formulario para «la aprobación exprés en 29 días».',
    options: [
      {
        label: 'Implantar las aprobaciones obligatorias',
        hint: 'Nadie es culpable, todo según reglamento',
        result: 'Ahora cualquier decreto tuyo pasa por 14 despachos y vuelve con la nota «conviene precisar». El país vive, por primera vez en mucho tiempo, sin movimientos bruscos.',
        delayed: ['Las reformas se atascaron: el decreto de reparación de carreteras lleva dos meses en trámite. Mientras tanto, los baches crecen según su propio calendario.'],
      },
      {
        label: 'Rechazar: los decretos no se negocian',
        hint: 'La vertical del poder en todo su esplendor',
        result: 'Les recordaste quién firma los decretos en el país. El aparato se ofendió y empezó a cumplirlos «creativamente»: es decir, primero finge no haberlos visto.',
        delayed: ['Como represalia, el aparato empezó a devolver los decretos con la nota «han perdido vigencia durante el trámite». La mitad de las reformas se quedó atrapada entre despachos.'],
      },
      {
        label: 'Aprobar solo los decretos «sin importancia»',
        hint: 'Condecoraciones y nombramientos, según reglamento',
        result: 'A la larga cadena de aprobaciones fueron las condecoraciones, los nombramientos y los cambios de nombre de calles. Los decretos importantes van directos, pero ahora los burócratas exigen «gracias personales» y por escrito.',
        delayed: ['El «gracias personales por escrito» se convirtió en una tarifa. El aparato lo llama «procedimiento acelerado».'],
      },
    ],
  },
};
