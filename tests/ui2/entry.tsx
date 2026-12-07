import { createRoot } from 'react-dom/client';
import { Game } from '../../components/v2/Game';
import { localClient } from './local-client';
createRoot(document.getElementById('root')!).render(<Game clientFor={() => localClient} />);
