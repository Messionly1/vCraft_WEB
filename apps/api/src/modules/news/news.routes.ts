import { Router } from 'express';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import * as controller from './news.controller';

export const newsRouter = Router();
const admin = requireRole('ADMIN');
newsRouter.get('/news', controller.listNews);
newsRouter.get('/news/:newsId', controller.getNews);
newsRouter.get('/admin/news', authenticate('listNewsAdmin'), admin, controller.listNewsAdmin);
newsRouter.post('/admin/news', authenticate('createNews'), admin, controller.createNews);
newsRouter.get('/admin/news/:newsId', authenticate('getNewsAdmin'), admin, controller.getNewsAdmin);
newsRouter.patch('/admin/news/:newsId', authenticate('updateNews'), admin, controller.updateNews);
newsRouter.delete('/admin/news/:newsId', authenticate('deleteNews'), admin, controller.deleteNews);
newsRouter.put('/admin/news/:newsId/pin', authenticate('setNewsPin'), admin, controller.setNewsPin);
