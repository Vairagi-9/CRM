const refreshTokenController = ({ refreshTokenUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const refreshToken = req.body?.refreshToken || req.cookies?.refreshToken;

    logger.info('POST /auth/refresh-token - request', { requestId: res.locals.requestId });

    const tokens = await refreshTokenUsecase({ refreshToken });

    const isProduction = process.env.NODE_ENV === 'production';
    const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: tokens.expiresIn * 1000,
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_MAX_AGE_MS,
    });

    return ApiResponseHandler.success(res, { expiresIn: tokens.expiresIn }, 'Token refreshed successfully');
  });
};

export default refreshTokenController;
