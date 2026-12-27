import defaultPhoto from '../assets/img/default.png';

/** Photos des stations, nommées d'après leur id : assets/img/47.png. */
const photos = import.meta.glob<string>('../assets/img/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function getStationPhoto(stationId: number): string {
  return photos[`../assets/img/${stationId}.png`] ?? defaultPhoto;
}
