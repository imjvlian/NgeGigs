import { TaskFeedScreen } from '@/components/task-feed-screen';

/** Tab 3: Cuan Cepet — misi berhadiah dengan masa hold 24–72 jam. */
export default function CuanCepetScreen() {
  return (
    <TaskFeedScreen
      taskType="AD_CPA"
      title="Cuan Cepet"
      subtitle="Selesaikan misi brand, reward melewati masa hold sebelum cair."
      showRewardFilter
      showHoldFilter
    />
  );
}
