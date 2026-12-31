<?php
/**
 * Relais pour la position des joueurs.
 * squaremap n'autorise pas un autre site à la lire (CORS) : le site va donc la chercher lui-même.
 * vite.config.ts copie ce fichier dans dist/ avec l'adresse du serveur.
 */
$request = curl_init('%VITE_MAP_URL%/tiles/players.json');
curl_setopt_array($request, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FAILONERROR => true,
    CURLOPT_TIMEOUT => 5,
]);
$players = curl_exec($request);

header('Cache-Control: no-store');
if ($players === false) {
    http_response_code(502);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Serveur Minecraft injoignable : ' . curl_error($request));
}

header('Content-Type: application/json');
echo $players;
