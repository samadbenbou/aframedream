<?php

namespace App\Support;

use Illuminate\Database\ConnectionInterface;
use Illuminate\Database\Query\Builder;
use League\Flysystem\Config;
use League\Flysystem\DirectoryAttributes;
use League\Flysystem\FileAttributes;
use League\Flysystem\FilesystemAdapter;
use League\Flysystem\UnableToCopyFile;
use League\Flysystem\UnableToMoveFile;
use League\Flysystem\UnableToReadFile;
use League\Flysystem\UnableToRetrieveMetadata;
use League\MimeTypeDetection\FinfoMimeTypeDetector;

/** Keeps files in the database, in parts small enough for any server's packet and transaction limits. */
class DatabaseFilesystemAdapter implements FilesystemAdapter
{
    private const CHUNK = 768 * 1024;   // 1 MB once encoded

    public function __construct(
        private readonly ConnectionInterface $db,
        private readonly string $disk,
        private readonly ?string $url = null,
    ) {}

    /** Used by Storage::url(). */
    public function getUrl(string $path): string
    {
        return $this->url.'/'.ltrim($path, '/');
    }

    public function fileExists(string $path): bool
    {
        return $this->files()->where('path', $path)->exists();
    }

    public function directoryExists(string $path): bool
    {
        return $this->under($path)->exists();
    }

    public function write(string $path, string $contents, Config $config): void
    {
        $this->db->transaction(function () use ($path, $contents, $config) {
            $this->delete($path);
            $id = $this->files()->insertGetId([
                'disk' => $this->disk,
                'path' => $path,
                'mime' => (new FinfoMimeTypeDetector)->detectMimeType($path, $contents),
                'size' => strlen($contents),
                'visibility' => $config->get(Config::OPTION_VISIBILITY, 'private'),
                'modified_at' => time(),
            ]);
            foreach (str_split($contents, self::CHUNK) as $position => $part) {
                $this->chunks()->insert(['file_id' => $id, 'position' => $position, 'content' => base64_encode($part)]);
            }
        });
    }

    public function writeStream(string $path, $contents, Config $config): void
    {
        $this->write($path, (string) stream_get_contents($contents), $config);
    }

    public function read(string $path): string
    {
        $file = $this->files()->where('path', $path)->first() ?? throw UnableToReadFile::fromLocation($path, 'not found');
        $contents = '';
        foreach ($this->chunks()->where('file_id', $file->id)->orderBy('position')->pluck('content') as $part) {
            $contents .= base64_decode($part);
        }
        if (strlen($contents) !== (int) $file->size) {
            throw UnableToReadFile::fromLocation($path, 'incomplete');
        }

        return $contents;
    }

    public function readStream(string $path)
    {
        $stream = fopen('php://temp', 'w+b');
        fwrite($stream, $this->read($path));
        rewind($stream);

        return $stream;
    }

    public function delete(string $path): void
    {
        $this->remove($this->files()->where('path', $path));
    }

    public function deleteDirectory(string $path): void
    {
        $this->remove($this->under($path));
    }

    /** Directories only exist through the files in them. */
    public function createDirectory(string $path, Config $config): void {}

    public function setVisibility(string $path, string $visibility): void
    {
        $this->files()->where('path', $path)->update(['visibility' => $visibility]);
    }

    public function visibility(string $path): FileAttributes
    {
        return $this->attributes($path, FileAttributes::ATTRIBUTE_VISIBILITY);
    }

    public function mimeType(string $path): FileAttributes
    {
        return $this->attributes($path, FileAttributes::ATTRIBUTE_MIME_TYPE);
    }

    public function lastModified(string $path): FileAttributes
    {
        return $this->attributes($path, FileAttributes::ATTRIBUTE_LAST_MODIFIED);
    }

    public function fileSize(string $path): FileAttributes
    {
        return $this->attributes($path, FileAttributes::ATTRIBUTE_FILE_SIZE);
    }

    public function listContents(string $path, bool $deep): iterable
    {
        $prefix = $path === '' ? '' : rtrim($path, '/').'/';
        $directories = [];
        foreach ($this->under($path)->orderBy('path')->get() as $file) {
            $parts = explode('/', substr($file->path, strlen($prefix)));
            if ($deep || count($parts) === 1) {
                yield $this->describe($file);
            }
            array_pop($parts);
            for ($depth = 1; $depth <= ($deep ? count($parts) : min(1, count($parts))); $depth++) {
                $directory = $prefix.implode('/', array_slice($parts, 0, $depth));
                if (! isset($directories[$directory])) {
                    $directories[$directory] = true;
                    yield new DirectoryAttributes($directory);
                }
            }
        }
    }

    public function move(string $source, string $destination, Config $config): void
    {
        if (! $this->fileExists($source)) {
            throw UnableToMoveFile::fromLocationTo($source, $destination);
        }
        if ($source !== $destination) {
            $this->db->transaction(function () use ($source, $destination) {
                $this->delete($destination);
                $this->files()->where('path', $source)->update(['path' => $destination]);
            });
        }
    }

    public function copy(string $source, string $destination, Config $config): void
    {
        if (! $this->fileExists($source)) {
            throw UnableToCopyFile::fromLocationTo($source, $destination);
        }
        $this->write($destination, $this->read($source), $config->withDefaults([Config::OPTION_VISIBILITY => $this->visibility($source)->visibility()]));
    }

    private function files(): Builder
    {
        return $this->db->table('stored_files')->where('disk', $this->disk);
    }

    private function chunks(): Builder
    {
        return $this->db->table('stored_file_chunks');
    }

    private function under(string $path): Builder
    {
        return $path === '' ? $this->files() : $this->files()->where('path', 'like', addcslashes(rtrim($path, '/'), '\\%_').'/%');
    }

    private function remove(Builder $files): void
    {
        $this->db->transaction(function () use ($files) {
            $ids = $files->pluck('id');
            $this->chunks()->whereIn('file_id', $ids)->delete();
            $this->files()->whereIn('id', $ids)->delete();
        });
    }

    private function attributes(string $path, string $attribute): FileAttributes
    {
        $file = $this->files()->where('path', $path)->first() ?? throw UnableToRetrieveMetadata::create($path, $attribute, 'not found');

        return $this->describe($file);
    }

    private function describe(object $file): FileAttributes
    {
        return new FileAttributes($file->path, (int) $file->size, $file->visibility, (int) $file->modified_at, $file->mime);
    }
}
