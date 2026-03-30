import React, { useState } from 'react';
import { Box } from '@mui/material';
import { useLanguage } from '../contexts/LanguageContext';
import CoParentInvitations from '../components/CoParent/CoParentInvitations';
import CoParentList from '../components/CoParent/CoParentList';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import PageHeader from '../components/common/PageHeader';

export default function CoParentManagement() {
  const { t } = useLanguage();
  const [coParentUpdated, setCoParentUpdated] = useState(0);

  const handleUpdate = () => setCoParentUpdated(prev => prev + 1);

  return (
    <Box sx={{ maxWidth: '1200px', mx: 'auto', px: { xs: 2, sm: 3 }, py: 2 }}>
      <PageHeader
        title={t('coparent.title')}
        icon={<PeopleAltIcon />}
        subtitle={t('coparent.subtitle')}
      />

      <CoParentList
        key={`coparent-list-${coParentUpdated}`}
        onCoParentUpdate={handleUpdate}
      />

      <Box sx={{ mt: 3 }}>
        <CoParentInvitations onCoParentUpdate={handleUpdate} />
      </Box>
    </Box>
  );
}
