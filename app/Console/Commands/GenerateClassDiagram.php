<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Database\Eloquent\Relations\Relation;
use ReflectionClass;
use ReflectionMethod;

class GenerateClassDiagram extends Command
{
    protected $signature = 'generate:class-diagram {--output=class-diagram.puml} {--models=app/Models} {--exclude=}';
    protected $description = 'Generate detailed UML Class Diagram from Laravel Models with relations';

    protected $relations = [];

    public function handle()
    {
        $modelsPath = base_path($this->option('models'));
        $outputFile = base_path($this->option('output'));
        $exclude = $this->option('exclude') ? explode(',', $this->option('exclude')) : [];

        if (!File::isDirectory($modelsPath)) {
            $this->error("Directory {$modelsPath} not found!");
            return 1;
        }

        $this->info('Scanning models...');
        $models = $this->getModels($modelsPath, $exclude);
        
        $this->info('Found ' . count($models) . ' models.');
        $this->info('Analyzing relations...');

        $uml = $this->generateDetailedPlantUML($models);
        
        File::put($outputFile, $uml);
        
        $this->info("Class diagram generated: {$outputFile}");
        $this->line('');
        $this->info('To view the diagram:');
        $this->line('1. Visit: https://www.plantuml.com/plantuml/uml/');
        $this->line('2. Paste the content from: ' . $outputFile);
        $this->line('3. Or use: java -jar plantuml.jar ' . $outputFile);
        
        return 0;
    }

    protected function getModels($path, $exclude = [])
    {
        $models = [];
        $files = File::allFiles($path);

        foreach ($files as $file) {
            if ($file->getExtension() === 'php') {
                $className = $this->getClassNameFromFile($file->getPathname());
                if ($className && class_exists($className)) {
                    $shortName = class_basename($className);
                    if (!in_array($shortName, $exclude)) {
                        $models[] = $className;
                    }
                }
            }
        }

        return $models;
    }

    protected function getClassNameFromFile($file)
    {
        $contents = File::get($file);
        
        if (preg_match('/namespace\s+(.+?);/', $contents, $namespaceMatch)) {
            $namespace = $namespaceMatch[1];
        } else {
            return null;
        }

        if (preg_match('/class\s+(\w+)/', $contents, $classMatch)) {
            $className = $classMatch[1];
            return $namespace . '\\' . $className;
        }

        return null;
    }

    protected function generateDetailedPlantUML($models)
    {
        $uml = "@startuml\n";
        $uml .= "!theme plain\n";
        $uml .= "skinparam classAttributeIconSize 0\n";
        $uml .= "skinparam classFontSize 11\n";
        $uml .= "skinparam class {\n";
        $uml .= "  BackgroundColor White\n";
        $uml .= "  BorderColor #2C3E50\n";
        $uml .= "  ArrowColor #34495E\n";
        $uml .= "  FontName Arial\n";
        $uml .= "}\n";
        $uml .= "hide empty members\n\n";

        $this->relations = [];

        // Generate classes
        foreach ($models as $modelClass) {
            $uml .= $this->generateClassDefinition($modelClass);
        }

        // Generate relations
        $uml .= "\n' Relations\n";
        foreach ($this->relations as $relation) {
            $uml .= $relation . "\n";
        }

        $uml .= "\n@enduml\n";

        return $uml;
    }

    protected function generateClassDefinition($modelClass)
    {
        try {
            $reflection = new ReflectionClass($modelClass);
            $modelName = $reflection->getShortName();
            $instance = new $modelClass;

            $uml = "class {$modelName} {\n";

            // Get fillable fields
            $fillable = $this->getFillableFields($reflection, $instance);
            foreach ($fillable as $field) {
                $uml .= "  +{$field}\n";
            }

            // Separator
            if (count($fillable) > 0) {
                $uml .= "  __\n";
            }

            // Get methods (relations and important methods)
            $methods = $this->getModelMethods($reflection, $modelClass, $modelName);
            foreach ($methods as $method) {
                $uml .= "  {$method}\n";
            }

            $uml .= "}\n\n";

            return $uml;

        } catch (\Exception $e) {
            $this->warn("Error processing {$modelClass}: " . $e->getMessage());
            return "";
        }
    }

    protected function getFillableFields($reflection, $instance)
    {
        $fields = [];

        try {
            if (property_exists($instance, 'fillable')) {
                $fillableProperty = $reflection->getProperty('fillable');
                $fillableProperty->setAccessible(true);
                $fields = $fillableProperty->getValue($instance);
            }
        } catch (\Exception $e) {
            // Silent fail
        }

        return $fields;
    }

    protected function getModelMethods($reflection, $modelClass, $modelName)
    {
        $methods = [];
        $reflectionMethods = $reflection->getMethods(ReflectionMethod::IS_PUBLIC);

        foreach ($reflectionMethods as $method) {
            if ($method->class !== $modelClass) {
                continue;
            }

            $methodName = $method->name;

            // Skip magic methods and common Eloquent methods
            if ($this->shouldSkipMethod($methodName)) {
                continue;
            }

            // Try to detect if it's a relation
            $relationType = $this->detectRelationType($method, $modelClass);

            if ($relationType) {
                $methods[] = "+{$methodName}()";
                $this->addRelation($modelName, $methodName, $relationType);
            } elseif (!str_starts_with($methodName, 'get') && 
                     !str_starts_with($methodName, 'set') &&
                     !str_starts_with($methodName, 'scope')) {
                $methods[] = "+{$methodName}()";
            }
        }

        return $methods;
    }

    protected function shouldSkipMethod($methodName)
    {
        $skipMethods = [
            'boot', 'booted', 'save', 'delete', 'update', 'create', 
            'find', 'all', 'where', 'first', 'query', 'newQuery',
            'fill', 'forceFill', 'push', 'finishSave', 'performUpdate',
            'performInsert', 'push', 'touch', 'touches', 'fireModelEvent',
            'getKey', 'getKeyName', 'getTable', 'getAttribute', 'setAttribute',
            '__construct', '__get', '__set', '__isset', '__unset', '__call',
            'toArray', 'toJson', 'jsonSerialize', 'fresh', 'refresh', 'replicate',
            'factory', 'newFactory', 'resolveRouteBinding', 'resolveChildRouteBinding'
        ];

        return in_array($methodName, $skipMethods);
    }

    protected function detectRelationType($method, $modelClass)
    {
        $methodName = $method->name;
        
        // Skip methods that are not relations
        $nonRelationMethods = ['factory', 'newFactory', 'resolveRouteBinding'];
        if (in_array($methodName, $nonRelationMethods)) {
            return null;
        }

        try {
            // Check method source code for relation keywords
            $source = $this->getMethodSource($method);
            
            if (strpos($source, 'hasMany(') !== false) {
                return 'HasMany';
            } elseif (strpos($source, 'hasOne(') !== false) {
                return 'HasOne';
            } elseif (strpos($source, 'belongsTo(') !== false) {
                return 'BelongsTo';
            } elseif (strpos($source, 'belongsToMany(') !== false) {
                return 'BelongsToMany';
            } elseif (strpos($source, 'morphMany(') !== false) {
                return 'MorphMany';
            } elseif (strpos($source, 'morphTo(') !== false) {
                return 'MorphTo';
            } elseif (strpos($source, 'morphOne(') !== false) {
                return 'MorphOne';
            }

            // Fallback: try to invoke if safe
            if ($method->getNumberOfRequiredParameters() == 0) {
                $instance = new $modelClass;
                $result = $method->invoke($instance);

                if ($result instanceof \Illuminate\Database\Eloquent\Relations\HasMany) {
                    return 'HasMany';
                } elseif ($result instanceof \Illuminate\Database\Eloquent\Relations\HasOne) {
                    return 'HasOne';
                } elseif ($result instanceof \Illuminate\Database\Eloquent\Relations\BelongsTo) {
                    return 'BelongsTo';
                } elseif ($result instanceof \Illuminate\Database\Eloquent\Relations\BelongsToMany) {
                    return 'BelongsToMany';
                } elseif ($result instanceof \Illuminate\Database\Eloquent\Relations\MorphMany) {
                    return 'MorphMany';
                } elseif ($result instanceof \Illuminate\Database\Eloquent\Relations\MorphTo) {
                    return 'MorphTo';
                } elseif ($result instanceof \Illuminate\Database\Eloquent\Relations\MorphOne) {
                    return 'MorphOne';
                }
            }

        } catch (\Exception $e) {
            // Silent fail - method might require parameters or have side effects
        }

        return null;
    }

    protected function getMethodSource($method)
    {
        try {
            $filename = $method->getFileName();
            $startLine = $method->getStartLine() - 1;
            $endLine = $method->getEndLine();
            $length = $endLine - $startLine;

            $source = file($filename);
            $body = implode("", array_slice($source, $startLine, $length));

            return $body;
        } catch (\Exception $e) {
            return '';
        }
    }

    protected function addRelation($fromModel, $methodName, $relationType)
    {
        // Convert method name to probable model name
        $toModel = str_replace('_', '', ucwords($methodName, '_'));
        $toModel = rtrim($toModel, 's'); // Remove plural 's' if exists

        $arrow = match($relationType) {
            'HasMany' => "{$fromModel} \"1\" --> \"*\" {$toModel}",
            'HasOne' => "{$fromModel} \"1\" --> \"1\" {$toModel}",
            'BelongsTo' => "{$fromModel} \"*\" --> \"1\" {$toModel}",
            'BelongsToMany' => "{$fromModel} \"*\" <--> \"*\" {$toModel}",
            'MorphMany' => "{$fromModel} \"1\" ..> \"*\" {$toModel}",
            'MorphTo' => "{$fromModel} \"*\" ..> \"1\" {$toModel}",
            'MorphOne' => "{$fromModel} \"1\" ..> \"1\" {$toModel}",
            default => "{$fromModel} --> {$toModel}"
        };

        $this->relations[] = $arrow;
    }
}