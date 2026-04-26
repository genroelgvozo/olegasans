import { useState } from 'react';
import { Layout } from '../../widgets/Layout';
import { Timeline } from '../../widgets/Timeline';
import { EmployeePanel } from '../../widgets/EmployeePanel';
import { TagPanel } from '../../widgets/TagPanel';

export default function TimelinePage() {
  const [employeesOpen, setEmployeesOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);

  return (
    <Layout
      onOpenEmployees={() => setEmployeesOpen(true)}
      onOpenTags={() => setTagsOpen(true)}
    >
      <Timeline />
      <EmployeePanel open={employeesOpen} onClose={() => setEmployeesOpen(false)} />
      <TagPanel open={tagsOpen} onClose={() => setTagsOpen(false)} />
    </Layout>
  );
}
