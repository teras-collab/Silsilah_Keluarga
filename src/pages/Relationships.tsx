import RelationshipsManager from '@/components/RelationshipsManager';
import { Helmet } from 'react-helmet-async';

export default function Relationships() {
  return (
    <>
      <Helmet>
        <title>Master Hubungan - Admin</title>
      </Helmet>

      <div className="p-6">
        <RelationshipsManager />
      </div>
    </>
  );
}
