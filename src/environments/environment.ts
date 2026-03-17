// This file can be replaced during build by using the `fileReplacements` array.
// `ng build` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  firebase: {
    apiKey: "AIzaSyAS29Iq9DypBafZ9qjyWJz3v30xV40_Plk",  // 🔑 La clé pour identifier votre projet
    authDomain: "agritunisie.firebaseapp.com",          // 🌐 Le domaine de votre projet
    projectId: "agritunisie",                           // 🆔 L'ID unique de votre projet
    storageBucket: "agritunisie.firebasestorage.app",    // 📦 Pour stocker des fichiers (photos)
    messagingSenderId: "167908955495",                   // 📱 Pour les notifications
    appId: "1:167908955495:web:cdfb9757799cdc94838bc2"    // 🆔 L'ID de votre application web
  }
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
