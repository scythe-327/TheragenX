package com.theragenx.caseintake;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Service;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

@Service
public class CaseIntakeService {
  private final ObjectMapper mapper = new ObjectMapper();
  private final Path root = Path.of(".").toAbsolutePath().normalize();
  private JsonNode catalog() throws IOException { return mapper.readTree(Files.readString(root.resolve("catalog/field_catalog.json"))); }
  public JsonNode getCatalog() throws IOException { return catalog(); }
  public JsonNode getDuplicates() throws IOException { Path p=root.resolve("out/duplicates.json"); return Files.exists(p)?mapper.readTree(Files.readString(p)):mapper.createObjectNode().putArray("groups"); }
  public List<Map<String,Object>> listDocuments() throws IOException {
    List<Map<String,Object>> result=new ArrayList<>(); Path docs=root.resolve("documents");
    try(var stream=Files.list(docs)) { for(Path p: stream.filter(x->x.getFileName().toString().endsWith(".txt")).sorted().toList()) { String id=p.getFileName().toString().replace(".txt",""); Map<String,Object> row=new LinkedHashMap<>(); row.put("id",id); row.put("title",Files.readString(p).lines().filter(x->!x.isBlank()).findFirst().orElse(id)); Path out=root.resolve("out/"+id+".json"); JsonNode o=Files.exists(out)?mapper.readTree(Files.readString(out)):mapper.createObjectNode().putArray("cases"); row.put("numberOfCases",o.path("cases").size()); row.put("flags",mapper.convertValue(o.path("flags"),new TypeReference<List<String>>(){})); result.add(row); } }
    return result;
  }
  public Map<String,Object> getDocument(String id) throws IOException {
    Path text=root.resolve("documents/"+id+".txt"); if(!Files.exists(text)) throw new NoSuchFileException(id);
    Map<String,Object> result=new LinkedHashMap<>(); result.put("id",id); result.put("text",Files.readString(text, StandardCharsets.UTF_8)); Path out=root.resolve("out/"+id+".json"); result.put("extraction",Files.exists(out)?mapper.readTree(Files.readString(out)):null); return result;
  }
  public Map<String,Object> updateField(String documentId,int caseIndex,String fieldId,Map<String,Object> patch) throws IOException {
    Path output=root.resolve("out/"+documentId+".json"); if(!Files.exists(output)) throw new NoSuchFileException(documentId);
    ObjectNode document=(ObjectNode)mapper.readTree(Files.readString(output)); JsonNode cases=document.path("cases");
    if(!cases.isArray()||caseIndex<0||caseIndex>=cases.size()) throw new NoSuchFileException("case "+caseIndex);
    JsonNode fields=cases.get(caseIndex).path("fields"); if(!fields.isObject()||!fields.has(fieldId)) throw new NoSuchFileException(fieldId);
    ObjectNode updated=(ObjectNode)fields.get(fieldId); if(patch.containsKey("status"))updated.put("status",String.valueOf(patch.get("status"))); if(patch.containsKey("value"))updated.set("value",mapper.valueToTree(patch.get("value"))); if(patch.containsKey("note"))updated.put("note",String.valueOf(patch.get("note")));
    Files.writeString(output,mapper.writerWithDefaultPrettyPrinter().writeValueAsString(document)+"\n"); return Map.of("documentId",documentId,"caseIndex",caseIndex,"fieldId",fieldId,"field",updated);
  }
}
