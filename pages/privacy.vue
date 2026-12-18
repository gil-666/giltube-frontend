<template>
  <div class="pp-shell">
    <main class="pp-doc">
      <NuxtLink :to="localePath('/')" class="pp-back">{{ c.back }}</NuxtLink>
      <p class="pp-eyebrow">GilTube</p>
      <h1>{{ c.title }}</h1>
      <p class="pp-updated">{{ c.updated }}</p>

      <dl class="pp-facts">
        <template v-for="fact in c.facts" :key="fact[0]">
          <dt>{{ fact[0] }}</dt>
          <dd>{{ fact[1] }}</dd>
        </template>
      </dl>

      <section v-for="section in c.sections" :key="section.h">
        <h2>{{ section.h }}</h2>
        <p v-for="(p, i) in section.p || []" :key="`p${i}`">{{ p }}</p>
        <ul v-if="section.li">
          <li v-for="(item, i) in section.li" :key="`li${i}`">
            <strong v-if="item[0]">{{ item[0] }}</strong> {{ item[1] }}
          </li>
        </ul>
        <p v-for="(p, i) in section.after || []" :key="`a${i}`">{{ p }}</p>
      </section>

      <p class="pp-contact">
        {{ c.contactLine }}
        <a :href="`mailto:${CONTACT_EMAIL}`">{{ CONTACT_EMAIL }}</a>
      </p>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

definePageMeta({ layout: 'blank' })

// Must match the developer name and contact email on the Google Play listing.
const DEVELOPER = 'Polaris Apps (U.S)'
const CONTACT_EMAIL = 'gilbertorodriguezhernandez9@gmail.com'
const PACKAGE = 'com.gilservers.giltube'

type Section = { h: string, p?: string[], li?: [string, string][], after?: string[] }

const { locale } = useI18n()
const localePath = useLocalePath()

const en = {
  back: 'Back to GilTube',
  title: 'GilTube Privacy Policy',
  updated: 'Last updated: December 18, 2026',
  facts: [
    ['App', 'GilTube'],
    ['Android package', PACKAGE],
    ['Developer', DEVELOPER],
    ['Website', 'giltube.gilservers.com'],
    ['Contact', CONTACT_EMAIL],
  ] as [string, string][],
  sections: [
    {
      h: 'Who we are',
      p: [
        `This privacy policy explains how ${DEVELOPER} ("we", "us"), the developer of GilTube, collects, uses, shares and protects information when you use GilTube. GilTube is a video, movie, series and music service that is part of the GilServers Network. This policy covers the GilTube Android app (${PACKAGE}) published on Google Play by ${DEVELOPER}, the GilTube for Windows app, and the website giltube.gilservers.com.`,
        'You sign in to GilTube with a GILid account (auth.gilservers.com). The GILid privacy policy covers your GILid account itself. This policy covers everything GilTube does with your information.',
      ],
    },
    {
      h: 'Information we collect',
      li: [
        ['Account information.', 'When you sign in, GilTube receives your GILid user ID, username, display name, email address and profile picture.'],
        ['Content you create.', 'Videos, Geels (short videos), live streams, thumbnails, titles and descriptions, channels, comments, live chat and watch-party messages, poll votes, playlists, and themes you upload or create.'],
        ['Activity in GilTube.', 'Likes and dislikes, channel subscriptions, watch progress and watch history, daily watch time, songs you listen to, notification settings, and playback and subtitle preferences. We use these to run features such as Continue Watching, recommendations and your yearly Wrapped recap.'],
        ['Search and view counts.', 'Search queries are stored only as anonymous totals, which are not linked to your account, to suggest popular searches. View counts are stored per video without identifying you.'],
        ['Device information.', 'If you allow notifications, we store a push notification token, your device name and the app version, so we can send you notifications. On the web we store the browser push subscription.'],
        ['Camera, microphone and files.', 'The app uses the camera and microphone only when you choose to go live or record a Geel, and it reads files only when you pick them to upload. We store only what you choose to publish.'],
        ['Optional requests.', 'If you sign up for Android early access, we store the email address you enter. If you ask to import your YouTube channel, we store the channel address you submit.'],
        ['Technical data.', 'Like any web service, our servers process your IP address and basic request information to deliver content and to prevent abuse. We do not use it to build a profile of you.'],
      ],
      after: ['GilTube does not use advertising, ad identifiers or third-party analytics or tracking tools. It does not collect your precise location, contacts, SMS or call logs.'],
    },
    {
      h: 'How we use information',
      li: [
        ['', 'To provide GilTube: playing videos, movies, series and music, and publishing and showing the content you create.'],
        ['', 'To keep your account signed in, save your progress and settings, and sync them across your devices.'],
        ['', 'To send you notifications you have turned on, such as new uploads from channels you follow, replies, live streams and news.'],
        ['', 'To moderate content, prevent abuse and spam, keep the service reliable and secure, and meet legal obligations.'],
      ],
    },
    {
      h: 'Sharing',
      p: [
        'We do not sell or rent your personal information, and we do not share it for advertising.',
        'Some information is public by design: your channel, username, profile picture, public videos, Geels, comments, live chat messages, and like and dislike counts can be seen by other users.',
        'We use a small number of service providers that process data on our behalf: Google Firebase Cloud Messaging to deliver push notifications, and Google Play to distribute the Android app, deliver app updates and manage early-access testers (the email address you sign up with is added to a Google Group). We may also disclose information if the law requires it, or to protect our users, the service or the rights of others.',
      ],
    },
    {
      h: 'Retention and deletion',
      p: [
        'We keep your information while your account is active. You can delete your videos, Geels, comments, playlists and channels at any time.',
        'You can permanently delete your GilTube account in Account settings, either in the app or on giltube.gilservers.com. This removes your account and erases your channels, videos, comments, likes, history and other GilTube data. When you sign out, or when a device stops accepting notifications, its push token is deactivated and no longer used. You can also email us to ask for deletion or for a copy of your data, and we will respond within 30 days.',
        'IP addresses are not stored with your account. They may appear in server logs, which we use only for security and troubleshooting.',
      ],
    },
    {
      h: 'Security',
      p: ['All traffic to GilTube is encrypted with HTTPS. Sign-in tokens are stored in your device\'s secure storage, and we store only hashed session tokens on our servers. Access to our servers is restricted. No online service is completely secure, so please keep your GILid password private.'],
    },
    {
      h: 'Children',
      p: ['GilTube is not directed at children under 13, and we do not knowingly collect personal information from them. If you believe a child has given us personal information, contact us and we will delete it.'],
    },
    {
      h: 'Your choices',
      p: ['You can turn notifications off in the app or in your device settings, revoke camera and microphone permissions at any time, and edit or delete what you have published. Depending on where you live, you may also have the right to access, correct, export or delete your data. To use any of these rights, contact us.'],
    },
    {
      h: 'Changes to this policy',
      p: ['If we update this policy, we will change the date at the top of this page. If the changes are significant, we will also tell you in the app.'],
    },
  ] as Section[],
  contactLine: `Questions or requests about privacy in GilTube: ${DEVELOPER},`,
}

const es: typeof en = {
  back: 'Volver a GilTube',
  title: 'Política de privacidad de GilTube',
  updated: 'Última actualización: 18 de diciembre de 2026',
  facts: [
    ['App', 'GilTube'],
    ['Paquete de Android', PACKAGE],
    ['Desarrollador', DEVELOPER],
    ['Sitio web', 'giltube.gilservers.com'],
    ['Contacto', CONTACT_EMAIL],
  ],
  sections: [
    {
      h: 'Quiénes somos',
      p: [
        `Esta política de privacidad explica cómo ${DEVELOPER} ("nosotros"), desarrollador de GilTube, recopila, usa, comparte y protege la información cuando usas GilTube. GilTube es un servicio de videos, películas, series y música que forma parte de GilServers Network. Esta política cubre la app de GilTube para Android (${PACKAGE}), que ${DEVELOPER} publica en Google Play, la app GilTube para Windows y el sitio web giltube.gilservers.com.`,
        'Inicias sesión en GilTube con una cuenta GILid (auth.gilservers.com). La política de privacidad de GILid cubre tu cuenta GILid. Esta política cubre todo lo que GilTube hace con tu información.',
      ],
    },
    {
      h: 'Información que recopilamos',
      li: [
        ['Información de la cuenta.', 'Cuando inicias sesión, GilTube recibe tu ID de usuario de GILid, tu nombre de usuario, tu nombre visible, tu correo electrónico y tu foto de perfil.'],
        ['Contenido que creas.', 'Los videos, Geels (videos cortos), transmisiones en vivo, miniaturas, títulos y descripciones, canales, comentarios, mensajes del chat en vivo y de las watch parties, votos en encuestas, playlists y temas que subes o creas.'],
        ['Actividad en GilTube.', 'Tus "me gusta" y "no me gusta", tus suscripciones a canales, el progreso y el historial de reproducción, tu tiempo de visualización diario, las canciones que escuchas, tu configuración de notificaciones y tus preferencias de reproducción y subtítulos. Los usamos para funciones como Continuar viendo, las recomendaciones y tu resumen anual Wrapped.'],
        ['Búsquedas y vistas.', 'Las búsquedas se guardan solo como totales anónimos, sin relación con tu cuenta, para sugerir búsquedas populares. Las vistas se cuentan por video, sin identificarte.'],
        ['Información del dispositivo.', 'Si permites las notificaciones, guardamos un token de notificaciones push, el nombre de tu dispositivo y la versión de la app, para poder enviarte notificaciones. En la web guardamos la suscripción push del navegador.'],
        ['Cámara, micrófono y archivos.', 'La app usa la cámara y el micrófono solo cuando decides transmitir en vivo o grabar un Geel, y lee archivos solo cuando los eliges para subirlos. Solo guardamos lo que decides publicar.'],
        ['Solicitudes opcionales.', 'Si te registras para el acceso anticipado en Android, guardamos el correo que escribes. Si pides importar tu canal de YouTube, guardamos la dirección del canal que envías.'],
        ['Datos técnicos.', 'Como cualquier servicio web, nuestros servidores procesan tu dirección IP y datos básicos de cada solicitud para entregar el contenido y prevenir abusos. No la usamos para crear un perfil tuyo.'],
      ],
      after: ['GilTube no usa publicidad, identificadores de publicidad ni herramientas de análisis o rastreo de terceros. No recopila tu ubicación precisa, tus contactos, tus SMS ni tu registro de llamadas.'],
    },
    {
      h: 'Cómo usamos la información',
      li: [
        ['', 'Para ofrecer GilTube: reproducir videos, películas, series y música, y publicar y mostrar el contenido que creas.'],
        ['', 'Para mantener tu sesión iniciada, guardar tu progreso y tu configuración, y sincronizarlos entre tus dispositivos.'],
        ['', 'Para enviarte las notificaciones que activaste, como nuevos videos de los canales que sigues, respuestas, transmisiones en vivo y noticias.'],
        ['', 'Para moderar el contenido, prevenir abusos y spam, mantener el servicio confiable y seguro, y cumplir obligaciones legales.'],
      ],
    },
    {
      h: 'Con quién compartimos información',
      p: [
        'No vendemos ni rentamos tu información personal, y no la compartimos con fines publicitarios.',
        'Parte de la información es pública: tu canal, tu nombre de usuario, tu foto de perfil, tus videos públicos, tus Geels, tus comentarios, tus mensajes del chat en vivo y los conteos de "me gusta" y "no me gusta" pueden verlos otros usuarios.',
        'Usamos pocos proveedores de servicios, que procesan datos en nuestro nombre: Google Firebase Cloud Messaging para entregar notificaciones push, y Google Play para distribuir la app de Android, entregar actualizaciones y administrar a los testers de acceso anticipado (el correo con el que te registras se agrega a un Grupo de Google). También podemos revelar información si la ley lo exige, o para proteger a nuestros usuarios, el servicio o los derechos de otras personas.',
      ],
    },
    {
      h: 'Conservación y eliminación',
      p: [
        'Conservamos tu información mientras tu cuenta esté activa. Puedes eliminar tus videos, Geels, comentarios, playlists y canales en cualquier momento.',
        'Puedes eliminar tu cuenta de GilTube de forma permanente en Configuración de la cuenta, en la app o en giltube.gilservers.com. Esto elimina tu cuenta y borra tus canales, videos, comentarios, "me gusta", historial y demás datos de GilTube. Cuando cierras sesión, o cuando un dispositivo deja de aceptar notificaciones, su token push se desactiva y deja de usarse. También puedes escribirnos para pedir que eliminemos tus datos o te enviemos una copia, y te responderemos en un plazo de 30 días.',
        'Las direcciones IP no se guardan con tu cuenta. Pueden aparecer en los registros del servidor, que usamos solo para seguridad y para resolver problemas.',
      ],
    },
    {
      h: 'Seguridad',
      p: ['Todo el tráfico de GilTube está cifrado con HTTPS. Los tokens de inicio de sesión se guardan en el almacenamiento seguro de tu dispositivo, y en nuestros servidores solo guardamos tokens de sesión cifrados con hash. El acceso a nuestros servidores es restringido. Ningún servicio en línea es completamente seguro, así que mantén privada tu contraseña de GILid.'],
    },
    {
      h: 'Niños',
      p: ['GilTube no está dirigido a menores de 13 años, y no recopilamos a sabiendas información personal de ellos. Si crees que un menor nos dio información personal, contáctanos y la eliminaremos.'],
    },
    {
      h: 'Tus opciones',
      p: ['Puedes desactivar las notificaciones en la app o en la configuración de tu dispositivo, quitar los permisos de cámara y micrófono en cualquier momento, y editar o eliminar lo que hayas publicado. Según dónde vivas, también puedes tener derecho a acceder a tus datos, corregirlos, exportarlos o eliminarlos. Para ejercer cualquiera de estos derechos, contáctanos.'],
    },
    {
      h: 'Cambios a esta política',
      p: ['Si actualizamos esta política, cambiaremos la fecha al inicio de esta página. Si los cambios son importantes, también te avisaremos en la app.'],
    },
  ],
  contactLine: `Preguntas o solicitudes sobre la privacidad en GilTube: ${DEVELOPER},`,
}

const c = computed(() => (locale.value === 'es' ? es : en))

useHead({
  title: () => `${c.value.title} - ${DEVELOPER}`,
  meta: [{ name: 'description', content: () => `${c.value.title}. ${DEVELOPER}, ${PACKAGE}.` }],
})
</script>

<style scoped>
.pp-shell { min-height: 100vh; padding: 48px 20px 80px; background: #0f0f10; }
.pp-doc {
  max-width: 760px; margin: 0 auto; padding: 36px 40px;
  border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 18px; background: #141416;
  color: rgba(255, 255, 255, 0.78); font-size: 15px; line-height: 1.7;
}
.pp-back { color: #8ab4f8; font-size: 14px; font-weight: 600; text-decoration: none; }
.pp-back:hover { text-decoration: underline; }
.pp-eyebrow { margin: 28px 0 4px; font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(255, 255, 255, 0.55); }
h1 { margin: 0; font-size: 32px; line-height: 1.2; font-weight: 700; color: #fff; }
.pp-updated { margin: 8px 0 24px; font-size: 14px; color: rgba(255, 255, 255, 0.55); }
.pp-facts {
  display: grid; grid-template-columns: max-content 1fr; gap: 6px 18px; margin: 0 0 8px;
  padding: 16px 18px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); font-size: 14px;
}
.pp-facts dt { color: rgba(255, 255, 255, 0.55); }
.pp-facts dd { margin: 0; color: #fff; word-break: break-word; }
section { margin-top: 28px; }
h2 { margin: 0 0 8px; font-size: 19px; font-weight: 600; color: #fff; }
p { margin: 0 0 10px; }
ul { margin: 0 0 10px; padding-left: 20px; list-style: disc; }
li { margin-bottom: 8px; }
li strong { color: #fff; font-weight: 600; }
.pp-contact { margin-top: 32px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
.pp-contact a { color: #8ab4f8; }
@media (max-width: 640px) { .pp-doc { padding: 24px 20px; } h1 { font-size: 26px; } }
</style>
