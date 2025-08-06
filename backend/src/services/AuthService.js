const bcrypt = require('bcryptjs');
const { prisma } = require('../utils/prisma');
const JWTUtils = require('../utils/jwt');
const logger = require('../utils/logger');

class AuthService {
  static async register(userData) {
    try {
      const { email, password, role, name, phone, ...otherData } = userData;

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user with related data based on role
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          role,
          ...(role === 'CUSTOMER' && {
            customer: {
              create: {
                name,
                phone,
                ...otherData,
              },
            },
          }),
          ...(role === 'ADMIN' && {
            admin: {
              create: {
                name,
                phone,
                ...otherData,
              },
            },
          }),
        },
        include: {
          customer: true,
          admin: true,
        },
      });

      // Generate tokens
      const tokenPayload = { id: user.id, email: user.email, role: user.role };
      const { accessToken, refreshToken } = await JWTUtils.generateTokenPair(tokenPayload);

      // Store refresh token
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      logger.info(`User registered: ${email} with role ${role}`);

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          customer: user.customer,
          admin: user.admin,
        },
        tokens: { accessToken, refreshToken },
      };
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  static async login(email, password) {
    try {
      // Find user with related data
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          customer: true,
          admin: true,
        },
      });

      if (!user) {
        throw new Error('Invalid credentials');
      }

      if (!user.isActive) {
        throw new Error('Account is deactivated');
      }

      // Check password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() },
      });

      // Generate tokens
      const tokenPayload = { id: user.id, email: user.email, role: user.role };
      const { accessToken, refreshToken } = await JWTUtils.generateTokenPair(tokenPayload);

      // Store refresh token
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      logger.info(`User logged in: ${email}`);

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          customer: user.customer,
          admin: user.admin,
        },
        tokens: { accessToken, refreshToken },
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  static async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = await JWTUtils.verifyRefreshToken(refreshToken);

      // Check if refresh token exists in database
      const storedToken = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
        include: { user: true },
      });

      if (!storedToken || storedToken.expiresAt < new Date()) {
        throw new Error('Invalid or expired refresh token');
      }

      // Generate new tokens
      const tokenPayload = { 
        id: storedToken.user.id, 
        email: storedToken.user.email, 
        role: storedToken.user.role 
      };
      const { accessToken, refreshToken: newRefreshToken } = await JWTUtils.generateTokenPair(tokenPayload);

      // Remove old refresh token and store new one
      await prisma.$transaction([
        prisma.refreshToken.delete({
          where: { token: refreshToken },
        }),
        prisma.refreshToken.create({
          data: {
            token: newRefreshToken,
            userId: storedToken.user.id,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          },
        }),
      ]);

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      logger.error('Refresh token error:', error);
      throw error;
    }
  }

  static async logout(refreshToken) {
    try {
      if (refreshToken) {
        await prisma.refreshToken.deleteMany({
          where: { token: refreshToken },
        });
      }

      logger.info('User logged out');
      return { message: 'Logged out successfully' };
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  static async changePassword(userId, currentPassword, newPassword) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword },
      });

      // Invalidate all refresh tokens for security
      await prisma.refreshToken.deleteMany({
        where: { userId },
      });

      logger.info(`Password changed for user ${userId}`);
      return { message: 'Password changed successfully' };
    } catch (error) {
      logger.error('Change password error:', error);
      throw error;
    }
  }

  static async forgotPassword(email) {
    try {
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        // Don't reveal if email exists for security
        return { message: 'If email exists, reset instructions have been sent' };
      }

      // Generate reset token (you'd implement email sending here)
      const resetToken = await JWTUtils.generateAccessToken({ 
        id: user.id, 
        type: 'password-reset' 
      });

      // Store reset token (you'd implement this in a real app)
      logger.info(`Password reset requested for: ${email}`);
      
      return { message: 'If email exists, reset instructions have been sent' };
    } catch (error) {
      logger.error('Forgot password error:', error);
      throw error;
    }
  }
}

module.exports = AuthService;