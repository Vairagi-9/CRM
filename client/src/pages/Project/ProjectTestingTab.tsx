import TestingDevice from "@/pages/TestingDevice/TestingDevice";

type ProjectTestingTabProps = {
  projectId: string;
  projectName?: string;
  projectEpc?: string;
};

export default function ProjectTestingTab({
  projectId,
  projectName,
  projectEpc,
}: ProjectTestingTabProps) {
  return (
    <TestingDevice
      embedded
      projectContext={{
        projectId,
        projectName,
        projectEpc,
      }}
    />
  );
}
