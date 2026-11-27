import { AuthenticateProvider } from "./components/context/AuthenticateContext";
import { EmailValidateProvider } from "./components/context/EmailValidateContext";
import { HubsProvider } from "./components/context/HubsContext";
import { ImageBankProvider } from "./components/context/ImageBankContext";
import { ThemeProvider } from "./components/context/ThemeContext";
import { ToastProvider } from "./components/context/ToastContext";
import { UserProvider } from "./components/context/UserContext";
import RouterManager from "./components/routers/RouterManager";

const AppProviders = ({ children }: any) => (
  <ThemeProvider>
    <AuthenticateProvider>
      <UserProvider>
        <HubsProvider>
          <EmailValidateProvider>
            <ImageBankProvider>
              <ToastProvider>{children}</ToastProvider>
            </ImageBankProvider>
          </EmailValidateProvider>
        </HubsProvider>
      </UserProvider>
    </AuthenticateProvider>
  </ThemeProvider>
);

export default function App() {
  return (
    <AppProviders>
      <RouterManager />
    </AppProviders>
  );
}
// const var ="
// Hoy me desperté súper temprano para trabajar.

// Pero mientras estaba frente a la computadora, algo me puso a pensar…

// ¿Qué estoy haciendo?

// Sé que estoy haciendo muchas cosas. Todos los días trabajo, desarrollo nuevas funciones, corrijo errores…

// Pero ¿hacia dónde voy? ¿Qué es lo que realmente quiero conseguir? ¿Cuál es el norte?

// No sé si alguna vez te ha pasado algo parecido.

// Hola soy Jhon Mesa ceo y fundador de Aycoro, la primera red social de República Dominicana.

// Y esta mañana me di cuenta que llevo mucho tiempo trabajando para que Aycoro crezca, pero necesito definir exactamente qué quiero alcanzar.

// En el próximo vídeo voy a detallar las metas que propuse alcanzar con Aycoro antes de que se acabe el año.

// Y si te interesa seguir de cerca lo que significa construir una red social desde República Dominicana, acompáñame en este proceso.

// Sígueme y, si todavía no lo has hecho, descarga Aycoro. 
// Tu apoyo significa mucho para este proyecto.
// "
