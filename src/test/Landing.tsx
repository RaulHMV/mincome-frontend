import { useLocation } from 'react-router-dom';

/** Muestra la ruta a la que se llegó y el aviso que se mandó en el estado de la navegación. */
export default function Landing({ name }: { name: string }) {
  const { state } = useLocation();
  const notice = (state as { notice?: string } | null)?.notice;
  return (
    <div>
      <p>Pantalla: {name}</p>
      {notice && <p>{notice}</p>}
    </div>
  );
}
