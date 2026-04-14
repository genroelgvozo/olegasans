import { useState } from 'react';
import Layout from './Layout';
import EmployeePanel from './EmployeePanel';
import TagPanel from './TagPanel';
import Timeline from './Timeline/Timeline';
import { useTimeline } from '../hooks/useTimeline';

export default function MainPage() {
  const [employeesOpen, setEmployeesOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const timeline = useTimeline();

  return (
    <Layout
      onOpenEmployees={() => setEmployeesOpen(true)}
      onOpenTags={() => setTagsOpen(true)}
    >
      <Timeline {...timeline} />
      <EmployeePanel open={employeesOpen} onClose={() => setEmployeesOpen(false)} />
      <TagPanel open={tagsOpen} onClose={() => setTagsOpen(false)} />
    </Layout>
  );
}
