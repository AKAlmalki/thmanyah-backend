import { Injectable } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';

type DiscoveryEpisodeItem = {
  PK: string;
  SK: string;
  programId: string;
  episodeId: string;
  programTitle: string;
  episodeTitle: string;
  status: string;
  publishDate?: string | null;
  metadata?: unknown;
};

@Injectable()
export class DiscoveryRepository {
  private readonly tableName = process.env.DISCOVERY_TABLE ?? 'Discovery';
  private readonly doc: DynamoDBDocumentClient;

  constructor() {
    const endpoint = process.env.DYNAMODB_ENDPOINT;

    const client = new DynamoDBClient({
      region: 'local',
      ...(endpoint
        ? {
            endpoint,
            credentials: {
              accessKeyId: 'local',
              secretAccessKey: 'local',
            },
          }
        : {}),
    });

    this.doc = DynamoDBDocumentClient.from(client);
  }

  async upsertEpisode(item: DiscoveryEpisodeItem) {
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: item,
      }),
    );
  }

  async getEpisode(programId: string, episodeId: string) {
    const res = await this.doc.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: programId, SK: episodeId },
      }),
    );
    return res.Item ?? null;
  }

  async listEpisodesByProgram(programId: string, limit = 50) {
    const res = await this.doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: { ':pk': programId },
        Limit: Math.min(Math.max(limit, 1), 200),
        ScanIndexForward: false,
      }),
    );
    return res.Items ?? [];
  }
}

