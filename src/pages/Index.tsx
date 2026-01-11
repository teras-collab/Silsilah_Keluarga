import { Helmet } from 'react-helmet-async';
import Auth from './Auth';

export default function Index() {
  return (
    <>
      <Helmet>
        <title>Silsilah Keluarga Interaktif</title>
        <meta name="description" content="Aplikasi web untuk memvisualisasikan dan mengelola silsilah keluarga dengan diagram interaktif" />
      </Helmet>
      <Auth />
    </>
  );
}
