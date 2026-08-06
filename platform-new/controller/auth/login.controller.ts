const loginController = ({ loginUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    logger.info('POST /auth/login - request', { email: req.body.email, requestId: res.locals.requestId });

    const result = await loginUsecase(req.body, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const isProduction = process.env.NODE_ENV === 'production';
    const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

    res.cookie('accessToken', result.tokens.accessToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: result.tokens.expiresIn * 1000,
    });

    res.cookie('refreshToken', result.tokens.refreshToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_MAX_AGE_MS,
    });

    const responseData = {
      user: result.user,
      expiresIn: result.tokens.expiresIn,
    };

    return ApiResponseHandler.success(res, responseData, 'Login successful');
  });
};

export default loginController;
