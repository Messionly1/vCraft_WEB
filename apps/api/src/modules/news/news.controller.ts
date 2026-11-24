import type { Request, Response } from 'express';
import {
  adminQuery,
  createInput,
  newsId,
  parseFields,
  pinInput,
  publicQuery,
  updateInput,
} from './news.schemas';
import * as service from './news.service';

function publicCache(req: Request, res: Response) {
  res
    .vary('Authorization')
    .set('Cache-Control', req.headers.authorization ? 'private, no-store' : 'public, max-age=30');
}
export async function listNews(req: Request, res: Response) {
  const data = await service.listNews(parseFields(publicQuery, req.query));
  publicCache(req, res);
  res.json(data);
}
export async function getNews(req: Request, res: Response) {
  const data = await service.getNews(newsId(req.params.newsId));
  publicCache(req, res);
  res.json(data);
}
export async function listNewsAdmin(req: Request, res: Response) {
  res.json(await service.listNewsAdmin(parseFields(adminQuery, req.query)));
}
export async function getNewsAdmin(req: Request, res: Response) {
  res.json(await service.getNewsAdmin(newsId(req.params.newsId)));
}
export async function createNews(req: Request, res: Response) {
  res.status(201).json(await service.save(req.user!.id, createInput(req.body)));
}
export async function updateNews(req: Request, res: Response) {
  const id = newsId(req.params.newsId);
  res.json(await service.save(req.user!.id, updateInput(req.body), id));
}
export async function deleteNews(req: Request, res: Response) {
  await service.deleteNews(req.user!.id, newsId(req.params.newsId));
  res.status(204).end();
}
export async function setNewsPin(req: Request, res: Response) {
  const parsed = pinInput.safeParse(req.body);
  res.json(
    await service.setNewsPin(req.user!.id, newsId(req.params.newsId), parsed.data?.isPinned),
  );
}
