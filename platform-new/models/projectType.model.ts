const makeProjectTypeModel = ({ Database }: any) => {
  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT id, name, parent_id
       FROM project_types
       WHERE id = $1
       LIMIT 1`,
      [id],
    );

    return result.rows[0] ?? null;
  };

  const listRootTypes = async () => {
    const result = await Database.query(
      `SELECT id, name, parent_id
       FROM project_types
       WHERE parent_id IS NULL
       ORDER BY name ASC`,
    );

    return result.rows;
  };

  const listSubtypes = async (parentId: string) => {
    const result = await Database.query(
      `SELECT id, name, parent_id
       FROM project_types
       WHERE parent_id = $1
       ORDER BY name ASC`,
      [parentId],
    );

    return result.rows;
  };

  const findRootByName = async (name: string) => {
    const result = await Database.query(
      `SELECT id, name, parent_id
       FROM project_types
       WHERE parent_id IS NULL
         AND LOWER(name) = LOWER($1)
       LIMIT 1`,
      [name.trim()],
    );

    return result.rows[0] ?? null;
  };

  const findChildByName = async (name: string, parentId: string) => {
    const result = await Database.query(
      `SELECT id, name, parent_id
       FROM project_types
       WHERE parent_id = $1
         AND LOWER(name) = LOWER($2)
       LIMIT 1`,
      [parentId, name.trim()],
    );

    return result.rows[0] ?? null;
  };

  return {
    findById,
    listRootTypes,
    listSubtypes,
    findRootByName,
    findChildByName,
  };
};

export default makeProjectTypeModel;
