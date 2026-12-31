import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { findMistakes } from './src/data/records';

/** Ajoute à dist/ le relais PHP des joueurs, avec l'adresse du serveur. */
function playersRelay(mapUrl: string): Plugin {
    return {
        name: 'players-relay',
        apply: 'build',
        generateBundle() {
            if (!mapUrl) this.error('VITE_MAP_URL est vide : vérifie .env et .env.production.');
            const source = readFileSync('server/players.php', 'utf8').replace('%VITE_MAP_URL%', mapUrl);
            this.emitFile({ type: 'asset', fileName: 'players.php', source });
        },
    };
}

/** Refuse de charger un réseau dont les données contiennent une erreur, et dit où elle est. */
function networkCheck(): Plugin {
    const read = (path: string) => {
        try {
            return JSON.parse(readFileSync(`src/data/${path}`, 'utf8'));
        } catch (error) {
            throw new Error(`${path} est illisible : ${(error as Error).message}`);
        }
    };

    return {
        name: 'network-check',
        transform(_code, id) {
            if (!id.endsWith('/src/transit/network.ts')) return;
            const fileNames = readdirSync('src/data/lines').filter((name) => name.endsWith('.json'));
            const lines = fileNames.map((fileName) => ({ ...read(`lines/${fileName}`), fileName }));
            const mistakes = findMistakes(lines, read('nodes.json'));
            if (mistakes.length > 0) throw new Error(mistakes.join('\n'));
        },
        // En développement, une donnée modifiée recharge toute la page : le réseau est à reconstruire.
        hotUpdate({ file }) {
            if (!file.includes('/src/data/')) return;
            this.environment.moduleGraph.invalidateAll();
            this.environment.hot.send({ type: 'full-reload' });
            return [];
        },
    };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');

    return {
        plugins: [
            react(),
            tailwindcss(),
            networkCheck(),
            playersRelay(env.VITE_MAP_URL),
        ],
        server: {
            proxy: {
                // En développement, Vite joue le rôle du relais PHP.
                '/players.php': {
                    target: env.VITE_MAP_URL,
                    changeOrigin: true,
                    secure: false,
                    rewrite: () => '/tiles/players.json',
                },
            },
        },
    };
});
