import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { AdminCredential } from '../models/AdminCredential.js';
import { Property } from '../models/Property.js';
import { Enquiry } from '../models/Enquiry.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { SavedProperty } from '../models/SavedProperty.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { inMemoryStore } from '../services/store.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { generateAccessToken, generateRefreshToken, setAuthCookies } from '../utils/token.js';

// Helper to log audit events
const logAdminAction = async (
  actor: { userId: string; name?: string; email: string },
  action: string,
  targetType: string,
  targetId: string,
  details?: Record<string, any>,
  ip?: string
) => {
  const auditData = {
    actorId: actor.userId,
    actorName: actor.name || 'Admin',
    actorEmail: actor.email,
    action,
    targetType,
    targetId,
    details,
    ipAddress: ip,
  };

  if (mongoose.connection.readyState === 1) {
    try {
      await AuditLog.create(auditData);
    } catch (e) {
      console.error('Failed to write audit log:', e);
    }
  } else {
    inMemoryStore.auditLogs.unshift({
      _id: new mongoose.Types.ObjectId().toString(),
      ...auditData,
      createdAt: new Date(),
    });
  }
};

export const getAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (mongoose.connection.readyState === 1) {
      const [
        totalUsers,
        activeUsers,
        totalProperties,
        pendingApprovals,
        publishedListings,
        rejectedListings,
        soldListings,
        totalEnquiries,
        saleEnquiries,
        rentalEnquiries,
        constructionEnquiries,
        loanEnquiries,
        khbEnquiries,
        recentActivity,
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ accountStatus: 'active' }),
        Property.countDocuments(),
        Property.countDocuments({ approvalStatus: 'pending_review' }),
        Property.countDocuments({ publicationStatus: 'published' }),
        Property.countDocuments({ approvalStatus: 'rejected' }),
        Property.countDocuments({ availabilityStatus: 'sold' }),
        Enquiry.countDocuments(),
        Enquiry.countDocuments({ category: 'property' }),
        Enquiry.countDocuments({ category: 'general' }),
        Enquiry.countDocuments({ category: 'construction' }),
        Enquiry.countDocuments({ category: 'loan' }),
        Enquiry.countDocuments({ category: 'khb' }),
        AuditLog.find().sort({ createdAt: -1 }).limit(10),
      ]);

      // Aggregate breakdown for Recharts
      const categoryBreakdown = [
        { name: 'Property Enquiries', value: saleEnquiries },
        { name: 'Construction', value: constructionEnquiries },
        { name: 'Bank Loan', value: loanEnquiries },
        { name: 'KHB Assistance', value: khbEnquiries },
        { name: 'General Enquiries', value: rentalEnquiries },
      ];

      const propertyStatusBreakdown = [
        { status: 'Published', count: publishedListings },
        { status: 'Pending Review', count: pendingApprovals },
        { status: 'Rejected', count: rejectedListings },
        { status: 'Sold / Leased', count: soldListings },
      ];

      res.json({
        success: true,
        data: {
          metrics: {
            totalUsers,
            activeUsers,
            totalProperties,
            pendingApprovals,
            publishedListings,
            rejectedListings,
            soldListings,
            totalEnquiries,
          },
          charts: {
            categoryBreakdown,
            propertyStatusBreakdown,
          },
          recentActivity,
        },
      });
    } else {
      const totalUsers = inMemoryStore.users.length;
      const activeUsers = inMemoryStore.users.filter((u) => u.accountStatus === 'active').length;
      const totalProperties = inMemoryStore.properties.length;
      const pendingApprovals = inMemoryStore.properties.filter((p) => p.approvalStatus === 'pending_review').length;
      const publishedListings = inMemoryStore.properties.filter((p) => p.publicationStatus === 'published').length;
      const rejectedListings = inMemoryStore.properties.filter((p) => p.approvalStatus === 'rejected').length;
      const soldListings = inMemoryStore.properties.filter((p) => p.availabilityStatus === 'sold').length;

      const totalEnquiries = inMemoryStore.enquiries.length;
      const saleEnquiries = inMemoryStore.enquiries.filter((e) => e.category === 'property').length;
      const constructionEnquiries = inMemoryStore.enquiries.filter((e) => e.category === 'construction').length;
      const loanEnquiries = inMemoryStore.enquiries.filter((e) => e.category === 'loan').length;
      const khbEnquiries = inMemoryStore.enquiries.filter((e) => e.category === 'khb').length;
      const generalEnquiries = inMemoryStore.enquiries.filter((e) => e.category === 'general').length;

      const categoryBreakdown = [
        { name: 'Property Enquiries', value: saleEnquiries },
        { name: 'Construction', value: constructionEnquiries },
        { name: 'Bank Loan', value: loanEnquiries },
        { name: 'KHB Assistance', value: khbEnquiries },
        { name: 'General Enquiries', value: generalEnquiries },
      ];

      const propertyStatusBreakdown = [
        { status: 'Published', count: publishedListings },
        { status: 'Pending Review', count: pendingApprovals },
        { status: 'Rejected', count: rejectedListings },
        { status: 'Sold / Leased', count: soldListings },
      ];

      res.json({
        success: true,
        data: {
          metrics: {
            totalUsers,
            activeUsers,
            totalProperties,
            pendingApprovals,
            publishedListings,
            rejectedListings,
            soldListings,
            totalEnquiries,
          },
          charts: {
            categoryBreakdown,
            propertyStatusBreakdown,
          },
          recentActivity: inMemoryStore.auditLogs.slice(0, 10),
        },
      });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching analytics' });
  }
};

export const getAllPropertiesAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { approvalStatus, publicationStatus, propertyType, search } = req.query;

    if (mongoose.connection.readyState === 1) {
      const filter: any = {};
      if (approvalStatus) filter.approvalStatus = approvalStatus;
      if (publicationStatus) filter.publicationStatus = publicationStatus;
      if (propertyType) filter.propertyType = propertyType;
      if (search) {
        filter.$or = [
          { title: { $regex: search as string, $options: 'i' } },
          { referenceId: { $regex: search as string, $options: 'i' } },
          { 'location.locality': { $regex: search as string, $options: 'i' } },
        ];
      }

      const properties = await Property.find(filter)
        .populate('ownerId', 'name email phone')
        .sort({ createdAt: -1 });

      res.json({ success: true, data: properties });
    } else {
      let list = [...inMemoryStore.properties];
      if (approvalStatus) list = list.filter((p) => p.approvalStatus === approvalStatus);
      if (publicationStatus) list = list.filter((p) => p.publicationStatus === publicationStatus);
      if (propertyType) list = list.filter((p) => p.propertyType === propertyType);
      if (search) {
        const s = (search as string).toLowerCase();
        list = list.filter(
          (p) =>
            p.title.toLowerCase().includes(s) ||
            p.referenceId.toLowerCase().includes(s) ||
            p.location.locality.toLowerCase().includes(s)
        );
      }
      res.json({ success: true, data: list });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching admin properties' });
  }
};

export const approveProperty = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { publishImmediately = true } = req.body;

    if (mongoose.connection.readyState === 1) {
      const property = await Property.findById(id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.approvalStatus = 'approved';
      if (publishImmediately) {
        property.publicationStatus = 'published';
      }
      property.reviewedBy = new mongoose.Types.ObjectId(req.user?.userId);
      property.reviewedAt = new Date();
      await property.save();

      await Notification.create({
        userId: property.ownerId,
        title: 'Listing Approved!',
        message: `Your property listing "${property.title}" (Ref: ${property.referenceId}) has been approved by the administrator and is now live!`,
        type: 'listing_update',
        link: `/properties/${property.slug}`,
      });

      await logAdminAction(
        req.user!,
        'APPROVE_PROPERTY',
        'Property',
        property._id.toString(),
        { title: property.title, referenceId: property.referenceId },
        req.ip
      );

      res.json({ success: true, message: 'Property approved successfully', data: property });
    } else {
      const property = inMemoryStore.properties.find((p) => p._id === id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.approvalStatus = 'approved';
      if (publishImmediately) {
        property.publicationStatus = 'published';
      }
      property.reviewedAt = new Date();

      inMemoryStore.notifications.push({
        _id: new mongoose.Types.ObjectId().toString(),
        userId: property.ownerId,
        title: 'Listing Approved!',
        message: `Your property listing "${property.title}" (Ref: ${property.referenceId}) has been approved by the administrator and is now live!`,
        type: 'listing_update',
        link: `/properties/${property.slug}`,
        isRead: false,
        createdAt: new Date(),
      });

      await logAdminAction(
        req.user!,
        'APPROVE_PROPERTY',
        'Property',
        property._id,
        { title: property.title, referenceId: property.referenceId },
        req.ip
      );

      res.json({ success: true, message: 'Property approved successfully', data: property });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error approving property' });
  }
};

export const rejectProperty = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      res.status(400).json({ success: false, message: 'Please provide a reason for rejection' });
      return;
    }

    if (mongoose.connection.readyState === 1) {
      const property = await Property.findById(id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.approvalStatus = 'rejected';
      property.publicationStatus = 'unpublished';
      property.reviewNotes = reason;
      property.reviewedBy = new mongoose.Types.ObjectId(req.user?.userId);
      property.reviewedAt = new Date();
      await property.save();

      await Notification.create({
        userId: property.ownerId,
        title: 'Listing Not Approved',
        message: `Your property listing "${property.title}" was not approved. Reason: ${reason}`,
        type: 'listing_update',
        link: `/dashboard/properties`,
      });

      await logAdminAction(
        req.user!,
        'REJECT_PROPERTY',
        'Property',
        property._id.toString(),
        { title: property.title, reason },
        req.ip
      );

      res.json({ success: true, message: 'Property rejected', data: property });
    } else {
      const property = inMemoryStore.properties.find((p) => p._id === id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.approvalStatus = 'rejected';
      property.publicationStatus = 'unpublished';
      property.reviewNotes = reason;
      property.reviewedAt = new Date();

      inMemoryStore.notifications.push({
        _id: new mongoose.Types.ObjectId().toString(),
        userId: property.ownerId,
        title: 'Listing Not Approved',
        message: `Your property listing "${property.title}" was not approved. Reason: ${reason}`,
        type: 'listing_update',
        link: `/dashboard/properties`,
        isRead: false,
        createdAt: new Date(),
      });

      await logAdminAction(
        req.user!,
        'REJECT_PROPERTY',
        'Property',
        property._id,
        { title: property.title, reason },
        req.ip
      );

      res.json({ success: true, message: 'Property rejected', data: property });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error rejecting property' });
  }
};

export const togglePublishProperty = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1) {
      const property = await Property.findById(id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.publicationStatus = property.publicationStatus === 'published' ? 'unpublished' : 'published';
      await property.save();

      await logAdminAction(
        req.user!,
        property.publicationStatus === 'published' ? 'PUBLISH_PROPERTY' : 'UNPUBLISH_PROPERTY',
        'Property',
        property._id.toString(),
        { title: property.title },
        req.ip
      );

      res.json({ success: true, message: `Listing is now ${property.publicationStatus}`, data: property });
    } else {
      const property = inMemoryStore.properties.find((p) => p._id === id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.publicationStatus = property.publicationStatus === 'published' ? 'unpublished' : 'published';

      await logAdminAction(
        req.user!,
        property.publicationStatus === 'published' ? 'PUBLISH_PROPERTY' : 'UNPUBLISH_PROPERTY',
        'Property',
        property._id,
        { title: property.title },
        req.ip
      );

      res.json({ success: true, message: `Listing is now ${property.publicationStatus}`, data: property });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error toggling publication' });
  }
};

export const toggleFeatureProperty = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1) {
      const property = await Property.findById(id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.featured = !property.featured;
      await property.save();

      res.json({ success: true, message: `Property is now ${property.featured ? 'featured' : 'unfeatured'}`, data: property });
    } else {
      const property = inMemoryStore.properties.find((p) => p._id === id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.featured = !property.featured;
      res.json({ success: true, message: `Property is now ${property.featured ? 'featured' : 'unfeatured'}`, data: property });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error toggling featured status' });
  }
};

export const updatePropertyAvailability = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['available', 'under_offer', 'sold', 'rented', 'leased', 'withdrawn'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid availability status' });
      return;
    }

    if (mongoose.connection.readyState === 1) {
      const property = await Property.findById(id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.availabilityStatus = status;
      await property.save();

      await logAdminAction(
        req.user!,
        'UPDATE_PROPERTY_AVAILABILITY',
        'Property',
        property._id.toString(),
        { newStatus: status, title: property.title },
        req.ip
      );

      res.json({ success: true, message: `Property marked as ${status}`, data: property });
    } else {
      const property = inMemoryStore.properties.find((p) => p._id === id);
      if (!property) {
        res.status(404).json({ success: false, message: 'Property not found' });
        return;
      }

      property.availabilityStatus = status;

      await logAdminAction(
        req.user!,
        'UPDATE_PROPERTY_AVAILABILITY',
        'Property',
        property._id,
        { newStatus: status, title: property.title },
        req.ip
      );

      res.json({ success: true, message: `Property marked as ${status}`, data: property });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating availability' });
  }
};

export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { search, status } = req.query;

    if (mongoose.connection.readyState === 1) {
      const filter: any = {};
      if (status) filter.accountStatus = status;
      if (search) {
        filter.$or = [
          { name: { $regex: search as string, $options: 'i' } },
          { email: { $regex: search as string, $options: 'i' } },
          { phone: { $regex: search as string, $options: 'i' } },
        ];
      }

      const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
      res.json({ success: true, data: users });
    } else {
      let list = inMemoryStore.users.map((u) => {
        const { passwordHash: _, ...safe } = u;
        return safe;
      });

      if (status) list = list.filter((u) => u.accountStatus === status);
      if (search) {
        const s = (search as string).toLowerCase();
        list = list.filter(
          (u) =>
            u.name.toLowerCase().includes(s) ||
            u.email.toLowerCase().includes(s) ||
            u.phone.toLowerCase().includes(s)
        );
      }

      res.json({ success: true, data: list });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching users' });
  }
};

export const updateUserStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!['active', 'suspended'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid status' });
      return;
    }

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(id);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      if (user.role === 'admin' && status === 'suspended') {
        res.status(400).json({ success: false, message: 'Primary administrator accounts cannot be suspended' });
        return;
      }

      user.accountStatus = status;
      await user.save();

      await logAdminAction(
        req.user!,
        status === 'suspended' ? 'SUSPEND_USER' : 'ACTIVATE_USER',
        'User',
        user._id.toString(),
        { email: user.email, reason },
        req.ip
      );

      res.json({ success: true, message: `User status changed to ${status}`, data: user.toSafeObject() });
    } else {
      const user = inMemoryStore.users.find((u) => u._id === id);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      if (user.role === 'admin' && status === 'suspended') {
        res.status(400).json({ success: false, message: 'Primary administrator accounts cannot be suspended' });
        return;
      }

      user.accountStatus = status;

      await logAdminAction(
        req.user!,
        status === 'suspended' ? 'SUSPEND_USER' : 'ACTIVATE_USER',
        'User',
        user._id,
        { email: user.email, reason },
        req.ip
      );

      const { passwordHash: _, ...safe } = user;
      res.json({ success: true, message: `User status changed to ${status}`, data: safe });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating user status' });
  }
};

export const deleteUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);

    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(id);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      if (user.role === 'admin' || user._id.toString() === req.user?.userId) {
        res.status(400).json({ success: false, message: 'Administrator accounts cannot be deleted' });
        return;
      }

      await Promise.all([
        User.findByIdAndDelete(id),
        SavedProperty.deleteMany({ userId: id }),
        Notification.deleteMany({ userId: id }),
      ]);

      await logAdminAction(
        req.user!,
        'DELETE_USER',
        'User',
        id,
        { email: user.email, name: user.name },
        req.ip
      );

      res.json({ success: true, message: 'User deleted successfully' });
    } else {
      const idx = inMemoryStore.users.findIndex((u) => u._id === id);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      const user = inMemoryStore.users[idx];
      if (user.role === 'admin' || user._id === req.user?.userId) {
        res.status(400).json({ success: false, message: 'Administrator accounts cannot be deleted' });
        return;
      }

      inMemoryStore.users.splice(idx, 1);
      inMemoryStore.savedProperties = inMemoryStore.savedProperties.filter((s) => s.userId !== id);
      inMemoryStore.notifications = inMemoryStore.notifications.filter((n) => n.userId !== id);

      await logAdminAction(
        req.user!,
        'DELETE_USER',
        'User',
        id,
        { email: user.email, name: user.name },
        req.ip
      );

      res.json({ success: true, message: 'User deleted successfully' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting user' });
  }
};

export const getAllEnquiriesAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, status, search } = req.query;

    if (mongoose.connection.readyState === 1) {
      const filter: any = {};
      if (category) filter.category = category;
      if (status) filter.status = status;
      if (search) {
        filter.$or = [
          { customerName: { $regex: search as string, $options: 'i' } },
          { email: { $regex: search as string, $options: 'i' } },
          { phone: { $regex: search as string, $options: 'i' } },
          { referenceId: { $regex: search as string, $options: 'i' } },
        ];
      }

      const enquiries = await Enquiry.find(filter)
        .populate('propertyId', 'title referenceId location pricing')
        .sort({ createdAt: -1 });

      res.json({ success: true, data: enquiries });
    } else {
      let list = [...inMemoryStore.enquiries];
      if (category) list = list.filter((e) => e.category === category);
      if (status) list = list.filter((e) => e.status === status);
      if (search) {
        const s = (search as string).toLowerCase();
        list = list.filter(
          (e) =>
            e.customerName.toLowerCase().includes(s) ||
            e.email.toLowerCase().includes(s) ||
            e.phone.toLowerCase().includes(s) ||
            e.referenceId.toLowerCase().includes(s)
        );
      }
      res.json({ success: true, data: list });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching enquiries' });
  }
};

export const updateEnquiryStatusAndNotes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, internalNotes, customerResponse, followUpAt } = req.body;

    if (mongoose.connection.readyState === 1) {
      const enquiry = await Enquiry.findById(id);
      if (!enquiry) {
        res.status(404).json({ success: false, message: 'Enquiry not found' });
        return;
      }

      if (status) enquiry.status = status;
      if (internalNotes !== undefined) enquiry.internalNotes = internalNotes;
      if (customerResponse !== undefined) enquiry.customerResponse = customerResponse;
      if (followUpAt !== undefined) enquiry.followUpAt = followUpAt ? new Date(followUpAt) : undefined;
      enquiry.assignedAdminId = new mongoose.Types.ObjectId(req.user?.userId);

      await enquiry.save();

      // If user is linked and customerResponse is provided, notify them!
      if (enquiry.userId && customerResponse) {
        await Notification.create({
          userId: enquiry.userId,
          title: 'Update on Your Enquiry',
          message: `Banashankari Enterprises responded to your enquiry (Ref: ${enquiry.referenceId}): "${customerResponse.slice(0, 80)}..."`,
          type: 'enquiry_update',
          link: '/dashboard/enquiries',
        });
      }

      await logAdminAction(
        req.user!,
        'UPDATE_ENQUIRY',
        'Enquiry',
        enquiry._id.toString(),
        { referenceId: enquiry.referenceId, status, hasInternalNotes: !!internalNotes },
        req.ip
      );

      res.json({ success: true, message: 'Enquiry updated successfully', data: enquiry });
    } else {
      const enquiry = inMemoryStore.enquiries.find((e) => e._id === id);
      if (!enquiry) {
        res.status(404).json({ success: false, message: 'Enquiry not found' });
        return;
      }

      if (status) enquiry.status = status;
      if (internalNotes !== undefined) enquiry.internalNotes = internalNotes;
      if (customerResponse !== undefined) enquiry.customerResponse = customerResponse;
      if (followUpAt !== undefined) enquiry.followUpAt = followUpAt;
      enquiry.updatedAt = new Date();

      if (enquiry.userId && customerResponse) {
        inMemoryStore.notifications.push({
          _id: new mongoose.Types.ObjectId().toString(),
          userId: enquiry.userId,
          title: 'Update on Your Enquiry',
          message: `Banashankari Enterprises responded to your enquiry (Ref: ${enquiry.referenceId}): "${customerResponse.slice(0, 80)}..."`,
          type: 'enquiry_update',
          link: '/dashboard/enquiries',
          isRead: false,
          createdAt: new Date(),
        });
      }

      await logAdminAction(
        req.user!,
        'UPDATE_ENQUIRY',
        'Enquiry',
        enquiry._id,
        { referenceId: enquiry.referenceId, status },
        req.ip
      );

      res.json({ success: true, message: 'Enquiry updated successfully', data: enquiry });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error updating enquiry' });
  }
};

export const deleteEnquiry = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);

    if (mongoose.connection.readyState === 1) {
      const enquiry = await Enquiry.findByIdAndDelete(id);
      if (!enquiry) {
        res.status(404).json({ success: false, message: 'Enquiry not found' });
        return;
      }

      await logAdminAction(
        req.user!,
        'DELETE_ENQUIRY',
        'Enquiry',
        id,
        { referenceId: enquiry.referenceId, customerName: enquiry.customerName },
        req.ip
      );

      res.json({ success: true, message: 'Enquiry deleted successfully' });
    } else {
      const idx = inMemoryStore.enquiries.findIndex((e) => e._id === id);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'Enquiry not found' });
        return;
      }

      const [removed] = inMemoryStore.enquiries.splice(idx, 1);

      await logAdminAction(
        req.user!,
        'DELETE_ENQUIRY',
        'Enquiry',
        id,
        { referenceId: removed.referenceId, customerName: removed.customerName },
        req.ip
      );

      res.json({ success: true, message: 'Enquiry deleted successfully' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error deleting enquiry' });
  }
};

export const getAuditLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    if (mongoose.connection.readyState === 1) {
      const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
      res.json({ success: true, data: logs });
    } else {
      res.json({ success: true, data: inMemoryStore.auditLogs.slice(0, 100) });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching audit logs' });
  }
};

export const updateAdminCredentials = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const { currentPassword, newAdminId, newEmail, newPassword } = req.body;
    if (!currentPassword || typeof currentPassword !== 'string') {
      res.status(400).json({ success: false, message: 'Current password is required to update credentials.' });
      return;
    }

    const trimmedAdminId = typeof newAdminId === 'string' ? newAdminId.toLowerCase().trim() : '';
    const trimmedEmail = typeof newEmail === 'string' ? newEmail.toLowerCase().trim() : '';
    const trimmedPassword = typeof newPassword === 'string' ? newPassword : '';

    if (!trimmedAdminId && !trimmedEmail && !trimmedPassword) {
      res.status(400).json({ success: false, message: 'Please provide a new Admin ID, email, or password.' });
      return;
    }

    if (trimmedAdminId && !/^[a-z0-9_.-]{3,32}$/.test(trimmedAdminId)) {
      res.status(400).json({
        success: false,
        message: 'Admin ID must be 3-32 characters (letters, numbers, ., _, - only).',
      });
      return;
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      return;
    }

    if (trimmedPassword && trimmedPassword.length < 8) {
      res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
      return;
    }

    if (mongoose.connection.readyState === 1) {
      const adminCred = await AdminCredential.findById(req.user.userId).select('+passwordHash');
      if (adminCred) {
        const isCurrentValid = await adminCred.comparePassword(currentPassword);
        if (!isCurrentValid) {
          res.status(401).json({ success: false, message: 'Current password is incorrect.' });
          return;
        }

        if (trimmedAdminId && trimmedAdminId !== adminCred.adminId) {
          const idExists = await AdminCredential.findOne({
            adminId: trimmedAdminId,
            _id: { $ne: adminCred._id },
          });
          if (idExists) {
            res.status(409).json({ success: false, message: 'That Admin ID is already in use.' });
            return;
          }
          adminCred.adminId = trimmedAdminId;
        }

        if (trimmedEmail && trimmedEmail !== adminCred.email) {
          adminCred.email = trimmedEmail;
        }

        if (trimmedPassword) {
          const salt = await bcrypt.genSalt(10);
          adminCred.passwordHash = await bcrypt.hash(trimmedPassword, salt);
        }

        await adminCred.save();

        const accessToken = generateAccessToken({
          _id: adminCred._id,
          email: adminCred.email,
          role: 'admin',
        });
        const refreshToken = generateRefreshToken({
          _id: adminCred._id,
          email: adminCred.email,
          role: 'admin',
        });
        setAuthCookies(res, accessToken, refreshToken);

        await logAdminAction(
          { userId: adminCred._id.toString(), name: adminCred.name, email: adminCred.email },
          'UPDATE_ADMIN_CREDENTIALS',
          'AdminCredential',
          adminCred._id.toString(),
          {
            adminIdUpdated: Boolean(trimmedAdminId),
            emailUpdated: Boolean(trimmedEmail),
            passwordUpdated: Boolean(trimmedPassword),
          },
          req.ip
        );

        res.json({
          success: true,
          message: 'Admin login credentials updated successfully.',
          user: adminCred.toSafeObject(),
          accessToken,
        });
        return;
      }

      const adminUser = await User.findById(req.user.userId).select('+passwordHash');
      if (!adminUser) {
        res.status(404).json({ success: false, message: 'Admin account not found.' });
        return;
      }

      const isCurrentValid = await adminUser.comparePassword(currentPassword);
      if (!isCurrentValid) {
        res.status(401).json({ success: false, message: 'Current password is incorrect.' });
        return;
      }

      if (trimmedAdminId && trimmedAdminId !== adminUser.adminId) {
        const idExists = await User.findOne({ adminId: trimmedAdminId, _id: { $ne: adminUser._id } });
        if (idExists) {
          res.status(409).json({ success: false, message: 'That Admin ID is already in use.' });
          return;
        }
        adminUser.adminId = trimmedAdminId;
      }

      if (trimmedEmail && trimmedEmail !== adminUser.email) {
        const emailExists = await User.findOne({ email: trimmedEmail, _id: { $ne: adminUser._id } });
        if (emailExists) {
          res.status(409).json({ success: false, message: 'That email address is already in use by another account.' });
          return;
        }
        adminUser.email = trimmedEmail;
      }

      if (trimmedPassword) {
        const salt = await bcrypt.genSalt(10);
        adminUser.passwordHash = await bcrypt.hash(trimmedPassword, salt);
      }

      await adminUser.save();

      const accessToken = generateAccessToken(adminUser);
      const refreshToken = generateRefreshToken(adminUser);
      setAuthCookies(res, accessToken, refreshToken);

      await logAdminAction(
        { userId: adminUser._id.toString(), name: adminUser.name, email: adminUser.email },
        'UPDATE_ADMIN_CREDENTIALS',
        'User',
        adminUser._id.toString(),
        { emailUpdated: Boolean(trimmedEmail), passwordUpdated: Boolean(trimmedPassword) },
        req.ip
      );

      res.json({
        success: true,
        message: 'Admin login credentials updated successfully.',
        user: adminUser.toSafeObject(),
        accessToken,
      });
    } else {
      const adminUser = inMemoryStore.users.find((u) => u._id === req.user?.userId);
      if (!adminUser) {
        res.status(404).json({ success: false, message: 'Admin account not found.' });
        return;
      }

      const isCurrentValid = await bcrypt.compare(currentPassword, adminUser.passwordHash);
      if (!isCurrentValid) {
        res.status(401).json({ success: false, message: 'Current password is incorrect.' });
        return;
      }

      if (trimmedAdminId && trimmedAdminId !== adminUser.adminId) {
        const idExists = await User.findOne({ adminId: trimmedAdminId, _id: { $ne: adminUser._id } });
        if (idExists) {
          res.status(409).json({ success: false, message: 'That Admin ID is already in use.' });
          return;
        }
        adminUser.adminId = trimmedAdminId;
      }

      if (trimmedEmail && trimmedEmail !== adminUser.email) {
        const emailExists = inMemoryStore.users.find(
          (u) => u.email === trimmedEmail && u._id !== adminUser._id
        );
        if (emailExists) {
          res.status(409).json({ success: false, message: 'That email address is already in use by another account.' });
          return;
        }
        adminUser.email = trimmedEmail;
      }

      if (trimmedPassword) {
        const salt = await bcrypt.genSalt(10);
        adminUser.passwordHash = await bcrypt.hash(trimmedPassword, salt);
      }
      adminUser.updatedAt = new Date();

      const accessToken = generateAccessToken(adminUser);
      const refreshToken = generateRefreshToken(adminUser);
      setAuthCookies(res, accessToken, refreshToken);

      const { passwordHash: _, ...safeUser } = adminUser;
      res.json({
        success: true,
        message: 'Admin login credentials updated successfully.',
        user: safeUser,
        accessToken,
      });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to update admin credentials' });
  }
};
