const getProjectFilesUsecase = ({
  getProjectByIdUsecase,
  documentModel,
  createDownloadPresignedUrl,
  logger,
}: any) => {
  return async (
    projectId: string,
    userId: string,
    userPermissions: string[],
    userRole?: string,
  ) => {
    await getProjectByIdUsecase(
      projectId,
      userId,
      userPermissions,
      userRole,
    );

    const { documents } = await documentModel.list({
      project_id: projectId,
      page:1,
      limit:1000,
    });    

    logger.info("Generating project file download URLs", {
      projectId,
      userId,
      fileCount: documents.length,
    });

    const projectFiles = await Promise.all(
      documents.map(async (document: { file_path: string; file_name?: string }) => ({
        file_path: document.file_path,
        file_name: document.file_name || document.file_path.split("/").pop() || document.file_path,
        download_url: await createDownloadPresignedUrl(document.file_path),
      })),
    );

    return projectFiles;
  };
};

export default getProjectFilesUsecase;
