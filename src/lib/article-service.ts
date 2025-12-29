
'use client';

import type { Article } from './types';
import { addActivityLog } from './activity-log-service';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const ARTICLES_ENDPOINT = `${API_URL}/articles`;

export const getArticles = async (): Promise<Article[]> => {
  try {
    const response = await fetch(ARTICLES_ENDPOINT, { cache: 'no-store' });
    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Failed to fetch articles: ${response.status} - ${responseText}`);
    }
    const articles = JSON.parse(responseText);
    return articles;
  } catch (error) {
    console.error("[article-service] Error fetching articles:", error);
    return [];
  }
};

export const getArticleById = async (id: string): Promise<Article | undefined> => {
  try {
    const response = await fetch(`${ARTICLES_ENDPOINT}/${id}`, { cache: 'no-store' });
    const responseText = await response.text();

    if (!response.ok) {
      if (response.status === 404) return undefined;
      throw new Error(`Failed to fetch article: ${response.status} - ${responseText}`);
    }
    const article = JSON.parse(responseText);
    return article;
  } catch (error) {
    console.error(`[article-service] Error fetching article by ID (${id}):`, error);
    return undefined;
  }
};

export const addArticle = async (articleData: Omit<Article, 'id'>): Promise<Article | null> => {
  try {
    const response = await fetch(ARTICLES_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(articleData),
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Failed to create article: ${response.status} - ${responseText}`);
    }

    const newArticle = JSON.parse(responseText);
    addActivityLog({
      actorRole: 'Administrador',
      actionType: 'CREATE_ARTICLE',
      entityType: 'Artículo',
      entityId: newArticle.id,
      description: `Se creó el artículo: "${newArticle.name}".`
    });
    return newArticle;
  } catch (error) {
    console.error("[article-service] CRITICAL ERROR: Failed to save new article via API. Article Data:", articleData, "Error:", error);
    return null;
  }
};

export const updateArticle = async (updatedArticle: Article): Promise<Article | undefined> => {
  try {
    const response = await fetch(`${ARTICLES_ENDPOINT}/${updatedArticle.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updatedArticle),
    });

    const responseText = await response.text();

    if (!response.ok) {
      throw new Error(`Failed to update article: ${response.status} - ${responseText}`);
    }

    const result = JSON.parse(responseText);
    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'UPDATE_ARTICLE',
        entityType: 'Artículo',
        entityId: result.id,
        description: `Se actualizó el artículo: "${result.name}".`
    });
    return result;
  } catch (error) {
    console.error("[article-service] CRITICAL ERROR: Failed to save updated article via API. Article Data:", updatedArticle, "Error:", error);
    return undefined;
  }
};

export const deleteArticle = async (id: string): Promise<boolean> => {
  try {
    const articleToDelete = await getArticleById(id);
    const response = await fetch(`${ARTICLES_ENDPOINT}/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const responseText = await response.text();
      throw new Error(`Failed to delete article: ${response.status} - ${responseText}`);
    }
    
    if (articleToDelete) {
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'DELETE_ARTICLE',
            entityType: 'Artículo',
            entityId: id,
            description: `Se eliminó el artículo: "${articleToDelete.name}".`
        });
    }
    return true;
  } catch (error) {
    console.error(`[article-service] CRITICAL ERROR: Error deleting article with id ${id} via API:`, error);
    return false;
  }
};
